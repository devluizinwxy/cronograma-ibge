/* ============================================================
   STORE: estado, salvamento automático, sincronização e estatísticas
   - Tudo é salvo no navegador (localStorage) a cada alteração.
   - Se a API (/api/data) estiver configurada na Vercel, sincroniza
     entre Luis, Iris e William usando um "código da turma".
   ============================================================ */
(function () {
  'use strict';
  const D = window.DATA;
  const KEY = 'ibge-cronograma-v1';
  const BACKUP_KEY = 'ibge-cronograma-v1-backup';

  const blankUser = () => ({ logs: [], deleted: [], days: {}, updatedAt: 0 });
  const blankState = () => {
    const users = {};
    D.USERS.forEach((u) => (users[u.id] = blankUser()));
    return { me: null, room: '', users, lastSync: 0 };
  };

  let S = blankState();
  const listeners = [];
  let saveTimer = null;
  let pushTimer = null;
  const sync = { status: 'local', msg: 'Salvo neste aparelho', busy: false };

  // ---------- util ----------
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const now = () => Date.now();
  const clampInt = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.floor(Number(v) || 0)));

  function sanitizeUser(u) {
    const o = blankUser();
    if (!u || typeof u !== 'object') return o;
    o.updatedAt = Number(u.updatedAt) || 0;
    o.deleted = Array.isArray(u.deleted) ? u.deleted.filter((x) => typeof x === 'string').slice(-2000) : [];
    o.logs = (Array.isArray(u.logs) ? u.logs : [])
      .filter((l) => l && typeof l.id === 'string' && D.TOPIC[l.topic])
      .map((l) => ({
        id: l.id, day: clampInt(l.day, 1, D.TOTAL_DAYS), topic: l.topic,
        done: clampInt(l.done, 0, 1000), right: clampInt(l.right, 0, 1000), ts: Number(l.ts) || 0,
      }))
      .filter((l) => l.right <= l.done && l.done > 0);
    const days = u.days && typeof u.days === 'object' ? u.days : {};
    Object.keys(days).forEach((k) => {
      const n = Number(k);
      if (!(n >= 1 && n <= D.TOTAL_DAYS)) return;
      const d = days[k] || {};
      o.days[n] = {
        studied: typeof d.studied === 'string' ? d.studied.slice(0, 40) : null,
        pomo: clampInt(d.pomo, 0, 99),
        plan: D.POMO.some((p) => p.id === d.plan) ? d.plan : null,
        note: typeof d.note === 'string' ? d.note.slice(0, 600) : '',
        ts: Number(d.ts) || 0,
      };
    });
    return o;
  }

  // mescla duas versões do mesmo usuário sem perder nada
  function mergeUser(a, b) {
    a = sanitizeUser(a); b = sanitizeUser(b);
    const deleted = Array.from(new Set(a.deleted.concat(b.deleted)));
    const del = new Set(deleted);
    const map = new Map();
    a.logs.concat(b.logs).forEach((l) => { if (!del.has(l.id) && !map.has(l.id)) map.set(l.id, l); });
    const out = blankUser();
    out.deleted = deleted.slice(-2000);
    out.logs = Array.from(map.values()).sort((x, y) => x.ts - y.ts);
    const keys = new Set(Object.keys(a.days).concat(Object.keys(b.days)));
    keys.forEach((k) => {
      const x = a.days[k], y = b.days[k];
      if (x && y) {
        const win = (y.ts > x.ts) ? y : x;
        out.days[k] = Object.assign({}, win, { pomo: Math.max(x.pomo, y.pomo) });
      } else out.days[k] = Object.assign({}, x || y);
    });
    out.updatedAt = Math.max(a.updatedAt, b.updatedAt);
    return out;
  }

  // ---------- persistência ----------
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const p = JSON.parse(raw);
        S = blankState();
        S.me = D.USERS.some((u) => u.id === p.me) ? p.me : null;
        S.room = typeof p.room === 'string' ? p.room : '';
        S.lastSync = Number(p.lastSync) || 0;
        D.USERS.forEach((u) => (S.users[u.id] = sanitizeUser(p.users && p.users[u.id])));
      }
    } catch (e) {
      console.warn('Falha ao ler dados salvos', e);
      try { const raw = localStorage.getItem(KEY); if (raw) localStorage.setItem(BACKUP_KEY, raw); } catch (_) { /* ignore */ }
    }
  }
  function saveNow() {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
      sync.msg = S.room ? sync.msg : 'Salvo neste aparelho';
    } catch (e) {
      sync.status = 'error'; sync.msg = 'Não foi possível salvar neste navegador';
    }
  }
  function changed(userId) {
    if (userId) S.users[userId].updatedAt = now();
    clearTimeout(saveTimer);
    saveNow();
    emit();
    if (S.room && userId && userId === S.me) schedulePush();
  }
  function emit(kind) { listeners.forEach((f) => { try { f(kind || 'data'); } catch (e) { console.error(e); } }); }
  function onChange(f) { listeners.push(f); }

  // ---------- ações ----------
  function setMe(id) { S.me = id; saveNow(); emit(); pull(); }
  function setRoom(room) {
    S.room = String(room || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40);
    sync.status = S.room ? 'idle' : 'local';
    sync.msg = S.room ? 'Conectando…' : 'Salvo neste aparelho';
    saveNow(); emit();
    if (S.room) pull(true);
  }
  function dayState(userId, n) {
    return S.users[userId].days[n] || { studied: null, pomo: 0, plan: null, note: '', ts: 0 };
  }
  function patchDay(userId, n, patch) {
    const u = S.users[userId];
    const cur = Object.assign({ studied: null, pomo: 0, plan: null, note: '', ts: 0 }, u.days[n] || {});
    u.days[n] = Object.assign(cur, patch, { ts: now() });
    changed(userId);
  }
  function setStudied(userId, n, val) { patchDay(userId, n, { studied: val ? new Date().toISOString() : null }); }
  function addPomo(userId, n) { patchDay(userId, n, { pomo: dayState(userId, n).pomo + 1 }); }
  function addLog(userId, n, topic, done, right) {
    done = clampInt(done, 0, 1000); right = clampInt(right, 0, 1000);
    if (!D.TOPIC[topic]) return 'Escolha um assunto.';
    if (done < 1) return 'Informe quantas questões você fez.';
    if (right > done) return 'Acertos não podem ser maiores que as questões feitas.';
    S.users[userId].logs.push({ id: uid(), day: n, topic, done, right, ts: now() });
    changed(userId);
    return null;
  }
  function delLog(userId, id) {
    const u = S.users[userId];
    u.logs = u.logs.filter((l) => l.id !== id);
    u.deleted.push(id);
    changed(userId);
  }
  function resetUser(userId) {
    S.users[userId] = blankUser();
    S.users[userId].updatedAt = now();
    changed(userId);
  }

  // ---------- backup ----------
  function exportJSON() { return JSON.stringify({ app: 'cronograma-ibge', v: 1, exportedAt: new Date().toISOString(), users: S.users }, null, 2); }
  function importJSON(text) {
    const p = JSON.parse(text);
    if (!p || !p.users) throw new Error('Arquivo inválido');
    D.USERS.forEach((u) => {
      if (p.users[u.id]) S.users[u.id] = mergeUser(S.users[u.id], p.users[u.id]);
      S.users[u.id].updatedAt = now();
    });
    saveNow(); emit();
    if (S.room) schedulePush(true);
  }

  // ---------- sincronização ----------
  function apiUrl() { return '/api/data?room=' + encodeURIComponent(S.room); }
  function setSync(status, msg) { sync.status = status; sync.msg = msg; emit('sync'); }

  async function pull(force) {
    if (!S.room || sync.busy) return;
    if (location.protocol === 'file:') { setSync('local', 'Sincronização só funciona no site publicado'); return; }
    sync.busy = true;
    try {
      const r = await fetch(apiUrl(), { cache: 'no-store' });
      if (r.status === 501) { setSync('local', 'Banco online não configurado (modo local)'); return; }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      let needPush = false;
      const before = JSON.stringify(S.users);
      D.USERS.forEach((u) => {
        const remote = j.users && j.users[u.id];
        if (!remote) { if (u.id === S.me && (S.users[u.id].logs.length || Object.keys(S.users[u.id].days).length)) needPush = true; return; }
        const merged = mergeUser(S.users[u.id], remote);
        if (u.id === S.me && JSON.stringify(merged) !== JSON.stringify(sanitizeUser(remote))) needPush = true;
        S.users[u.id] = merged;
      });
      S.lastSync = now();
      saveNow();
      if (JSON.stringify(S.users) !== before) emit('remote');
      setSync('ok', 'Sincronizado às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
      if (needPush || force) schedulePush(true);
    } catch (e) {
      setSync('error', 'Sem conexão: seus dados estão salvos neste aparelho');
    } finally { sync.busy = false; }
  }
  function schedulePush(fast) {
    clearTimeout(pushTimer);
    pushTimer = setTimeout(push, fast ? 200 : 1500);
  }
  async function push() {
    if (!S.room || !S.me || location.protocol === 'file:') return;
    try {
      const r = await fetch(apiUrl(), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: S.me, data: S.users[S.me] }),
      });
      if (r.status === 501) { setSync('local', 'Banco online não configurado (modo local)'); return; }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      setSync('ok', 'Sincronizado às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
    } catch (e) {
      setSync('error', 'Sem conexão: tentaremos de novo');
      pushTimer = setTimeout(push, 15000);
    }
  }
  function startAutoSync() {
    setInterval(() => { if (!document.hidden) pull(); }, 25000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); });
    window.addEventListener('online', () => pull());
    window.addEventListener('pagehide', () => { try { saveNow(); } catch (_) { /* ignore */ } });
  }

  // ---------- estatísticas ----------
  const isoToYmd = (iso) => (iso ? iso.slice(0, 10) : '');

  function stats(userId) {
    const u = S.users[userId];
    const byTopic = {}, byDisc = {}, byEixo = {}, byDay = {};
    Object.keys(D.DISCS).forEach((k) => (byDisc[k] = { done: 0, right: 0 }));
    Object.keys(D.EIXOS).forEach((k) => (byEixo[k] = { done: 0, right: 0 }));
    let done = 0, right = 0;
    u.logs.forEach((l) => {
      const t = D.TOPIC[l.topic];
      (byTopic[l.topic] = byTopic[l.topic] || { done: 0, right: 0 });
      byTopic[l.topic].done += l.done; byTopic[l.topic].right += l.right;
      byDisc[t.disc].done += l.done; byDisc[t.disc].right += l.right;
      byEixo[t.eixo].done += l.done; byEixo[t.eixo].right += l.right;
      (byDay[l.day] = byDay[l.day] || { done: 0, right: 0 });
      byDay[l.day].done += l.done; byDay[l.day].right += l.right;
      done += l.done; right += l.right;
    });
    let studied = 0, studiedStudyPhase = 0, pomo = 0;
    const studiedMap = {};
    for (let n = 1; n <= D.TOTAL_DAYS; n++) {
      const d = u.days[n];
      if (d && d.studied) { studied++; studiedMap[n] = true; if (n <= D.STUDY_DAYS) studiedStudyPhase++; }
      if (d) pomo += d.pomo;
    }
    // sequência: dias do plano consecutivos estudados até o último dia útil já vencido
    const today = D.ymd(new Date());
    let last = 0;
    D.DAYS.forEach((d) => { if (d.date <= today) last = d.n; });
    let streak = 0;
    let i = last;
    if (i > 0 && !studiedMap[i]) i--; // o dia de hoje ainda pode ser feito
    while (i >= 1 && studiedMap[i]) { streak++; i--; }
    let best = 0, run = 0;
    for (let n = 1; n <= D.TOTAL_DAYS; n++) { if (studiedMap[n]) { run++; best = Math.max(best, run); } else run = 0; }

    const acc = (o) => (o.done ? o.right / o.done : null);
    const accOverall = acc({ done, right });
    // nota estimada: acerto de cada disciplina x nº de questões da prova (só com dados)
    let est = 0, estUsed = 0;
    Object.keys(D.DISCS).forEach((k) => {
      const a = acc(byDisc[k]);
      if (a !== null) { est += a * D.DISCS[k].questoes; estUsed += D.DISCS[k].questoes; }
    });
    const xp = studied * 20 + done + right + pomo * 3;
    const level = 1 + Math.floor(Math.sqrt(xp / 10));
    return { done, right, wrong: done - right, acc: accOverall, byTopic, byDisc, byEixo, byDay, studied, studiedStudyPhase,
      studiedMap, pomo, streak, best, xp, level, est: estUsed ? est : null, estCover: estUsed, acc_: acc };
  }

  const TITLES = [[1, 'Recruta'], [4, 'Aprendiz do Censo'], [7, 'Recenseador Júnior'], [10, 'Recenseador Pro'], [13, 'Supervisor de Campo'], [16, 'Mestre do Censo']];
  function titleOf(level) { let t = TITLES[0][1]; TITLES.forEach((x) => { if (level >= x[0]) t = x[1]; }); return t; }

  // dia do plano para "hoje"
  function currentDay(userId) {
    const today = D.ymd(new Date());
    let todayDay = 0;
    D.DAYS.forEach((d) => { if (d.date <= today) todayDay = d.n; });
    if (todayDay === 0) return 1;
    const st = userId ? stats(userId).studiedMap : {};
    // mostra o dia de hoje; se já terminou e ainda houver atrasado, o app avisa na tela
    return todayDay;
  }
  function firstPending(userId) {
    const st = stats(userId).studiedMap;
    const today = D.ymd(new Date());
    for (let i = 0; i < D.DAYS.length; i++) if (D.DAYS[i].date <= today && !st[D.DAYS[i].n]) return D.DAYS[i].n;
    return 0;
  }

  window.Store = {
    get state() { return S; },
    sync, load, saveNow, onChange, emit, setMe, setRoom, dayState, patchDay, setStudied, addPomo,
    addLog, delLog, resetUser, exportJSON, importJSON, pull, push, startAutoSync,
    stats, titleOf, currentDay, firstPending, mergeUser, sanitizeUser, isoToYmd,
  };
})();
