/* ============================================================
   APP: telas, Pomodoro e gráficos
   ============================================================ */
(function () {
  'use strict';
  const D = window.DATA;
  const St = window.Store;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DOW = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const UI = window.UI;
  const USERS = () => St.activeProfiles();
  const userById = (id) => St.profile(id) || { id: '?', name: '?', color: '#888888', avatar: {} };
  const av = (u, size) => UI.avatar(u.avatar, size || 32, u.color);
  const ic = (n, sz, col) => UI.icon(n, sz, col);
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
  const pctTxt = (a, b) => (b ? Math.round((a / b) * 100) + '%' : '—');
  const fmtDay = (s) => { const d = D.parseYmd(s); return DOW[d.getDay()] + ' ' + String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };
  const fmtBR = (s) => s.split('-').reverse().join('/');
  const today = () => D.ymd(new Date());
  const meId = () => St.state.me;

  let tab = 'hoje';
  let viewDay = null;
  let panelUser = null;
  const charts = [];

  // ---------- util de UI ----------
  let toastT;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600);
  }
  const cssv = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  function killCharts() { while (charts.length) { try { charts.pop().destroy(); } catch (_) { /* ignore */ } } }
  function mkChart(id, cfg) {
    const c = document.getElementById(id);
    if (!c || !window.Chart) return null;
    const ch = new window.Chart(c, cfg);
    charts.push(ch);
    return ch;
  }
  function chartDefaults() {
    window.Chart.defaults.color = cssv('--muted');
    window.Chart.defaults.borderColor = cssv('--line');
    window.Chart.defaults.font.family = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
    window.Chart.defaults.maintainAspectRatio = false;
  }
  const centerText = {
    id: 'centerText',
    afterDraw(chart, _a, opts) {
      if (!opts || !opts.text) return;
      const { ctx, chartArea: { left, right, top, bottom } } = chart;
      ctx.save();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = cssv('--ink');
      ctx.font = '800 ' + (opts.size || 26) + 'px system-ui,sans-serif';
      ctx.fillText(opts.text, (left + right) / 2, (top + bottom) / 2 - (opts.sub ? 7 : 0));
      if (opts.sub) { ctx.fillStyle = cssv('--muted'); ctx.font = '600 11px system-ui,sans-serif'; ctx.fillText(opts.sub, (left + right) / 2, (top + bottom) / 2 + 15); }
      ctx.restore();
    },
  };

  // ---------- cabeçalho ----------
  function renderHeader() {
    themeBtn();
    const diff = Math.round((D.parseYmd(D.EXAM_DATE) - D.parseYmd(today())) / 86400000);
    $('#countdown').textContent = diff > 0 ? 'Faltam ' + diff + ' dias para a prova (31/01/2027)' : diff === 0 ? 'A PROVA É HOJE! Confie no seu preparo.' : 'Prova realizada. Boa sorte no resultado!';
    $('#who').innerHTML = USERS().map((u) =>
      '<button style="--c:' + u.color + '" data-who="' + u.id + '" aria-pressed="' + (meId() === u.id) + '" title="' + u.name + '">' + av(u, 28) + '<span class="wn">' + u.name + '</span></button>').join('')
      + (USERS().length < St.MAX_ACTIVE ? '<button class="addp" data-newprof="1" aria-label="Criar novo perfil" title="Criar novo perfil">' + ic('plus', 16) + '</button>' : '');
  }

  function themeBtn() {
    const m = themeMode(); const b = $('#theme');
    b.innerHTML = ic(m === 'auto' ? 'auto' : m === 'light' ? 'sun' : 'moon', 20);
    const nome = { auto: 'Automático', light: 'Claro', dark: 'Noturno' }[m];
    b.title = 'Tema: ' + nome + ' (toque para trocar)'; b.setAttribute('aria-label', 'Tema atual: ' + nome + '. Tocar para trocar.');
  }

  // ---------- pomodoro ----------
  const timer = { mode: 'foco', running: false, endAt: 0, remaining: 0, cycle: 0, day: 1, plan: 'classico', iv: null };
  let audioCtx = null;
  function beep() {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.25, 0.5].forEach((d) => {
        const o = audioCtx.createOscillator(); const g = audioCtx.createGain();
        o.frequency.value = 880; o.connect(g); g.connect(audioCtx.destination);
        g.gain.setValueAtTime(0.15, audioCtx.currentTime + d);
        g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + d + 0.2);
        o.start(audioCtx.currentTime + d); o.stop(audioCtx.currentTime + d + 0.22);
      });
    } catch (_) { /* ignore */ }
    try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (_) { /* ignore */ }
  }
  const planOf = (id) => D.POMO.find((p) => p.id === id) || D.POMO[0];
  const modeMs = (mode, p) => (mode === 'foco' ? p.foco : mode === 'pausa' ? p.pausa : p.longa) * 60000;
  const MODE_TXT = { foco: 'Foco', pausa: 'Pausa', longa: 'Pausa longa' };

  function timerSyncPlan(planId) {
    if (timer.plan !== planId && !timer.running) {
      timer.plan = planId; timer.mode = 'foco'; timer.cycle = 0; timer.remaining = modeMs('foco', planOf(planId));
    } else if (timer.plan !== planId) { timer.plan = planId; }
    if (!timer.remaining) timer.remaining = modeMs(timer.mode, planOf(timer.plan));
  }
  function fmtMs(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
  function timerUI() {
    const p = planOf(timer.plan);
    if (!timer.running && timer.mode === 'foco' && viewDay) timer.day = viewDay;
    const total = modeMs(timer.mode, p);
    const rem = timer.running ? Math.max(0, timer.endAt - Date.now()) : timer.remaining;
    const circ = 2 * Math.PI * 88;
    const arc = $('#ring-arc'); if (!arc) { return; }
    arc.style.strokeDasharray = circ;
    arc.style.strokeDashoffset = circ * (1 - rem / total);
    arc.style.stroke = timer.mode === 'foco' ? cssv('--brand') : cssv('--pt');
    $('#tm').textContent = fmtMs(rem);
    $('#md').textContent = MODE_TXT[timer.mode];
    $('#t-go').textContent = timer.running ? 'Pausar' : (rem < total ? 'Continuar' : (timer.mode === 'foco' ? 'Iniciar foco' : 'Iniciar pausa'));
    const info = $('#t-info');
    if (info) info.textContent = 'Contando para o dia ' + timer.day + ' · ciclo ' + ((timer.cycle % p.ciclos) + 1) + ' de ' + p.ciclos;
    document.title = timer.running ? fmtMs(rem) + ' · ' + MODE_TXT[timer.mode] : 'Rumo ao IBGE';
  }
  function timerTick() {
    const rem = timer.endAt - Date.now();
    if (rem <= 0) { timerDone(); } else timerUI();
  }
  function timerDone() {
    clearInterval(timer.iv); timer.running = false;
    const p = planOf(timer.plan);
    beep();
    if (timer.mode === 'foco') {
      timer.cycle++;
      if (meId()) St.addPomo(meId(), timer.day);
      toast('Foco concluído! Hora da pausa.');
      timer.mode = timer.cycle % p.ciclos === 0 ? 'longa' : 'pausa';
      timer.remaining = modeMs(timer.mode, p);
      timerStart();
    } else {
      toast('Pausa acabou. Pronto para o próximo foco?');
      timer.mode = 'foco'; timer.remaining = modeMs('foco', p);
      timerUI();
    }
  }
  function timerStart() {
    if (!timer.remaining) timer.remaining = modeMs(timer.mode, planOf(timer.plan));
    if (timer.mode === 'foco' && !timer.running) timer.day = viewDay || timer.day;
    timer.endAt = Date.now() + timer.remaining;
    timer.running = true;
    clearInterval(timer.iv);
    timer.iv = setInterval(timerTick, 250);
    timerUI();
  }
  function timerPause() {
    timer.remaining = Math.max(0, timer.endAt - Date.now());
    timer.running = false; clearInterval(timer.iv); timerUI();
  }
  function timerReset() {
    timer.running = false; clearInterval(timer.iv);
    timer.mode = 'foco'; timer.cycle = 0; timer.remaining = modeMs('foco', planOf(timer.plan)); timerUI();
  }
  function timerSkip() {
    const p = planOf(timer.plan);
    timer.running = false; clearInterval(timer.iv);
    if (timer.mode === 'foco') { timer.mode = 'pausa'; } else { timer.mode = 'foco'; }
    timer.remaining = modeMs(timer.mode, p); timerUI();
  }

  // ---------- tela: HOJE ----------
  function dayTotals(day) {
    const o = { meta: 0, done: 0, right: 0 };
    day.items.forEach((it) => { const p = itemProgress(day, it); o.meta += it.meta; o.done += Math.min(p.done, 99999); o.right += p.right; });
    return o;
  }
  function itemProgress(day, it, uid) {
    const u = St.state.users[uid || meId()];
    const logs = u.logs.filter((l) => l.day === day.n && (it.topic ? l.topic === it.topic : D.TOPIC[l.topic].disc === it.disc));
    return { done: logs.reduce((a, l) => a + l.done, 0), right: logs.reduce((a, l) => a + l.right, 0), logs };
  }
  function weakest(uid, n) {
    const s = St.stats(uid);
    return Object.keys(s.byTopic).filter((k) => s.byTopic[k].done >= 3)
      .map((k) => ({ id: k, acc: s.byTopic[k].right / s.byTopic[k].done, done: s.byTopic[k].done }))
      .sort((a, b) => a.acc - b.acc).slice(0, n);
  }

  function renderHoje() {
    const el = $('#v-hoje');
    const me = meId();
    if (!me) { el.innerHTML = ''; return; }
    const u = userById(me);
    if (viewDay === null) viewDay = St.currentDay(me);
    viewDay = Math.max(1, Math.min(D.TOTAL_DAYS, viewDay));
    const day = D.DAYS[viewDay - 1];
    const ds = St.dayState(me, day.n);
    const stats = St.stats(me);
    const t = today();
    const isToday = day.date === t;
    const late = day.date < t && !ds.studied;
    const pend = D.DAYS.filter((d) => d.date < t && !stats.studiedMap[d.n]).length;
    const planId = ds.plan || 'classico';
    const plan = planOf(planId);
    timerSyncPlan(planId);
    const target = D.DAY_TARGET_MIN[day.fase];
    const sessions = Math.ceil(target / plan.foco);
    const totalWithBreaks = sessions * plan.foco + (sessions - 1) * plan.pausa;
    const tot = dayTotals(day);

    const chips = [
      '<span class="chip ' + (day.fase === 'revisao' ? 'gray' : '') + '">' + (day.fase === 'estudo' ? 'Conteúdo novo' : 'Revisão em massa') + '</span>',
      isToday ? '<span class="chip">Hoje</span>' : (day.date > t ? '<span class="chip gray">Dia futuro (adiantando)</span>' : ''),
      ds.studied ? '<span class="chip">' + ic('check', 13) + ' Estudado em ' + fmtBR(St.isoToYmd(ds.studied)) + '</span>' : (late ? '<span class="chip bad">Atrasado</span>' : ''),
      stats.streak > 1 ? '<span class="chip warn">' + ic('flame', 14) + ' ' + stats.streak + ' dias seguidos</span>' : '',
    ].join(' ');

    // roteiro
    let steps;
    if (day.fase === 'estudo') {
      const tec = D.TOPIC[day.items[0].topic], aux = D.TOPIC[day.items[1].topic];
      const prevTxt = day.prev.length ? day.prev.map((id) => '<b>' + esc(D.TOPIC[id].s) + '</b>').join(' e ') : '';
      steps = [
        day.n === 1 ? '<b>Preparação (10 min):</b> separe a apostila do Censo, leia a distribuição de questões da prova (Técnicos 30 · Português 15 · Matemática 15) e organize o material.'
          : '<b>Ponte (10 min):</b> reveja de memória o que viu ontem (' + prevTxt + '). Hoje se apoia nisso.',
        '<b>Teoria de Técnicos (~70 min):</b> ' + esc(tec.t) + '. É metade da prova.',
        '<b>Teoria de ' + D.DISCS[aux.disc].short + ' (~50 min):</b> ' + esc(aux.t) + '.',
        '<b>Questões (~50 min):</b> meta de ' + tot.meta + ' questões. Registre abaixo e revise cada erro.',
        '<b>Feche o dia:</b> anote uma dúvida para amanhã e marque o dia como estudado.',
      ];
    } else {
      const w = weakest(me, 5);
      steps = [
        '<b>Aquecimento (15 min):</b> ' + (w.length ? 'reveja seus assuntos mais fracos: ' + w.map((x) => '<b>' + esc(D.TOPIC[x.id].s) + '</b> (' + Math.round(x.acc * 100) + '%)').join(', ') + '.' : 'registre questões para o app apontar seus pontos fracos.'),
        day.simulado ? '<b>Simulado:</b> faça as 60 questões de uma vez, cronometrado, sem consulta. Só depois confira o gabarito.' : '<b>Bateria de questões:</b> meta de ' + tot.meta + ' questões, escolhendo o assunto em cada registro.',
        '<b>Correção (40 min):</b> para cada erro, escreva em uma linha por que errou. Isso vira seu caderno de erros.',
        '<b>Feche o dia</b> marcando como estudado.',
      ];
    }

    let h = '';
    h += '<div class="card hero">' + heroArt()
      + '<div class="daynav"><button class="btn sm" data-nav="-1" aria-label="Dia anterior" ' + (viewDay <= 1 ? 'disabled' : '') + '>' + ic('left', 16) + '</button>'
      + '<div class="t"><span class="badge-d ' + (day.fase === 'revisao' ? 'rev' : '') + '">DIA ' + day.n + ' DE ' + D.TOTAL_DAYS + '</span> <span class="muted b small">' + fmtDay(day.date) + '</span>'
      + '<h2 style="margin-top:4px">' + esc(day.titulo) + '</h2></div>'
      + '<button class="btn sm" data-nav="1" aria-label="Próximo dia" ' + (viewDay >= D.TOTAL_DAYS ? 'disabled' : '') + '>' + ic('right', 16) + '</button></div>'
      + '<div class="row" style="margin-top:8px">' + chips + '</div>'
      + '<p class="msg">' + esc(D.MSG[day.n - 1].replace('{nome}', u.name)) + '</p>'
      + (pend > 0 && !(pend === 1 && late && isToday) ? '<div class="note" style="margin-top:10px">Você tem <b>' + pend + ' dia' + (pend > 1 ? 's' : '') + ' pendente' + (pend > 1 ? 's' : '') + '</b>. Sem culpa: faça quando puder e marque como estudado. <button class="btn sm" data-gopend="1" style="margin-left:6px">Ir para o primeiro</button></div>' : '')
      + '</div>';

    h += '<div class="hg"><div class="hc">';
    h += '<div class="card"><h3>Roteiro do dia</h3><ol class="steps">' + steps.map((s) => '<li><span>' + s + '</span></li>').join('') + '</ol></div>';

    // itens
    h += '<div class="card"><h3>Assuntos e questões</h3>';
    if (day.fase === 'estudo') h += '<p class="small muted" style="margin-top:4px">Roteiro de Técnicos baseado nos manuais de censos anteriores; ajuste conforme o sumário da apostila oficial da Cesgranrio.</p>';
    day.items.forEach((it, idx) => {
      const d = D.DISCS[it.disc];
      const pr = itemProgress(day, it);
      const topic = it.topic ? D.TOPIC[it.topic] : null;
      const p = Math.min(100, Math.round((pr.done / it.meta) * 100));
      h += '<div class="item" style="--c:' + d.color + '" data-idx="' + idx + '">';
      h += '<div class="lab">' + d.short + (topic ? ' · ' + esc(topic.n) + ' · ' + ['', 'fácil', 'médio', 'pesado'][topic.dif] : ' · ' + esc(it.label)) + '</div>';
      h += '<h3>' + esc(topic ? topic.t : it.label) + '</h3>';
      if (topic) {
        h += '<p class="foco"><b>O que estudar:</b> ' + esc(topic.foco) + '</p>';
        if (day.n > 1) h += '<p class="liga"><b>Liga com o anterior:</b> ' + esc(topic.liga) + '</p>';
      }
      h += '<div class="row spread small" style="margin-top:10px"><span><b>' + pr.done + '</b>/' + it.meta + ' feitas · <b>' + pr.right + '</b> certas · <b>' + pctTxt(pr.right, pr.done) + '</b></span><span class="muted">meta do dia ' + it.meta + '</span></div>';
      h += '<div class="bar" style="margin-top:4px"><i style="width:' + p + '%"></i></div>';
      h += '<div class="reg">';
      if (!topic) {
        const pool = (it.pool || D.TOPICS.filter((x) => x.disc === it.disc).map((x) => x.id));
        const opts = pool.map((id) => '<option value="' + id + '">' + esc(D.TOPIC[id].s) + '</option>').join('');
        h += '<label>Assunto<select class="r-topic">' + opts + '</select></label>';
      }
      h += '<label>Feitas<input class="r-done" type="number" min="1" max="1000" inputmode="numeric" placeholder="0"></label>'
        + '<label>Certas<input class="r-right" type="number" min="0" max="1000" inputmode="numeric" placeholder="0"></label>'
        + '<button class="btn pri" data-reg="' + idx + '">Registrar</button></div>';
      if (pr.logs.length) {
        h += '<ul class="logs">' + pr.logs.map((l) => '<li><span>' + esc(D.TOPIC[l.topic].s) + ': <b>' + l.right + '</b> certas de <b>' + l.done + '</b> (' + pctTxt(l.right, l.done) + ')</span><button class="x" data-dellog="' + l.id + '" aria-label="Apagar registro" title="Apagar">✕</button></li>').join('') + '</ul>';
      }
      h += '</div>';
    });
    h += '</div>';

    h += '</div><div class="hc side">';
    // pomodoro
    h += '<div class="card"><h3>Pomodoro: escolha o ritmo de hoje</h3>';
    h += '<div class="pomo-opts" style="margin-top:10px">' + D.POMO.map((p) =>
      '<button class="pomo-opt" data-plan="' + p.id + '" aria-pressed="' + (p.id === planId) + '"><div class="n">' + p.nome + '</div><div class="small muted">Pausa ' + p.pausa + ' min · longa ' + p.longa + ' min a cada ' + p.ciclos + ' focos</div><div class="small" style="margin-top:2px">' + p.desc + '</div></button>').join('') + '</div>';
    h += '<p class="small muted" style="margin-top:10px">Para ~' + (target / 60).toFixed(1).replace('.', ',') + ' h de estudo hoje: <b>' + sessions + ' sessões de ' + plan.foco + ' min</b> (cerca de ' + Math.floor(totalWithBreaks / 60) + 'h' + String(totalWithBreaks % 60).padStart(2, '0') + ' com pausas).</p>';
    h += '<div class="timer" style="margin-top:12px"><div class="ring"><svg viewBox="0 0 200 200" width="100%" height="100%"><circle cx="100" cy="100" r="88" fill="none" stroke="' + cssv('--line') + '" stroke-width="12"/><circle id="ring-arc" cx="100" cy="100" r="88" fill="none" stroke-width="12" stroke-linecap="round"/></svg><div class="tm" id="tm">25:00</div><div class="md" id="md">Foco</div></div>'
      + '<div class="row" style="justify-content:center"><button class="btn pri" id="t-go">Iniciar foco</button><button class="btn" id="t-skip">Pular fase</button><button class="btn ghost" id="t-reset">Zerar</button></div>'
      + '<p class="small muted" id="t-info"></p>'
      + '<p class="b">Sessões feitas neste dia: ' + ds.pomo + ' de ' + sessions + '</p></div></div>';

    // anotações + concluir
    h += '<div class="card"><h3>Anotações do dia</h3><textarea id="note" maxlength="600" placeholder="Dúvidas, macetes, o que errou…">' + esc(ds.note || '') + '</textarea>'
      + '<div class="row spread" style="margin-top:12px"><span class="small muted">' + (ds.studied ? 'Dia marcado como estudado.' : 'Estudou? Marque o dia (vale também para dia atrasado).') + '</span>'
      + (ds.studied ? '<button class="btn" data-studied="0">Desmarcar</button>' : '<button class="btn pri" data-studied="1">' + ic('check', 16) + ' Marcar dia como estudado</button>') + '</div></div>';

    h += '</div></div>';
    el.innerHTML = h;
    timerUI();
  }

  // ---------- tela: CRONOGRAMA ----------
  function renderCron() {
    const el = $('#v-cron');
    const me = meId();
    const st = me ? St.stats(me).studiedMap : {};
    const t = today();
    const sums = { tec: 0, pt: 0, mat: 0 };
    D.DAYS.forEach((d) => d.items.forEach((i) => (sums[i.disc] += i.meta)));
    const allQ = sums.tec + sums.pt + sums.mat;
    let h = '<div class="card"><h3>Como o plano funciona</h3><p class="small" style="margin-top:6px">São <b>30 dias úteis</b> para ver todo o edital, sempre com um assunto de Técnicos (metade da prova) e um de Português ou Matemática, alternando. Cada dia retoma o anterior. Os <b>15 dias úteis finais</b> são de revisão em massa, 3 simulados e muitas questões. Feriados (25/12 e 01/01) e fins de semana ficam de fora; a prova é no domingo, 31/01/2027.</p>'
      + '<div class="grid g3" style="margin-top:12px">'
      + Object.keys(D.DISCS).map((k) => '<div class="kpi"><span class="l" style="color:' + D.DISCS[k].color + '">' + D.DISCS[k].name + '</span><span class="v">' + D.DISCS[k].questoes + ' <small class="muted" style="font-size:.9rem">de 60 questões</small></span><span class="small muted">' + Math.round((sums[k] / allQ) * 100) + '% das questões treinadas no plano</span></div>').join('')
      + '</div></div>';
    let lastFase = '';
    D.DAYS.forEach((d) => {
      if (d.fase !== lastFase) {
        lastFase = d.fase;
        h += '<div class="phase"><h3>' + (d.fase === 'estudo' ? 'Fase 1 · dias 1 a 30: ver todo o edital' : 'Fase 2 · dias 31 a 45: revisão em massa e questões') + '</h3></div>';
      }
      const tot = d.items.reduce((a, i) => a + i.meta, 0);
      const mine = st[d.n];
      const status = mine ? '<span class="chip">' + ic('check', 13) + ' feito</span>' : d.date === t ? '<span class="chip warn">hoje</span>' : d.date < t ? '<span class="chip bad">atrasado</span>' : '<span class="chip gray">a fazer</span>';
      h += '<button class="crow ' + d.fase + (d.date === t ? ' today' : '') + '" data-go="' + d.n + '">'
        + '<span class="d"><span class="tiny muted">' + fmtDay(d.date).split(' ')[0] + '</span><b>' + fmtDay(d.date).split(' ')[1] + '</b></span>'
        + '<span><span class="b">Dia ' + d.n + ' · ' + esc(d.titulo) + '</span><br><span class="small muted">' + tot + ' questões' + (d.simulado ? ' · simulado' : '') + '</span></span>'
        + '<span class="st">' + status + ' ' + USERS().map((u) => '<span class="p ' + (St.state.users[u.id].days[d.n] && St.state.users[u.id].days[d.n].studied ? 'on' : '') + '" style="--c:' + u.color + '" title="' + u.name + '"></span>').join('') + '</span></button>';
    });
    el.innerHTML = h;
  }

  // ---------- tela: PAINEL ----------
  function renderPainel() {
    killCharts();
    const el = $('#v-painel');
    const me = meId();
    if (!me) { el.innerHTML = ''; return; }
    if (!panelUser || !St.profile(panelUser) || St.profile(panelUser).removed) panelUser = me;
    const uid = panelUser;
    const u = userById(uid);
    const s = St.stats(uid);
    const tabsU = '<div class="row">' + USERS().map((x) => '<button class="btn sm pbtn" style="' + (x.id === uid ? 'border-color:' + x.color + ';border-width:2px' : '') + '" data-panel="' + x.id + '">' + av(x, 22) + ' ' + x.name + (x.id === me ? ' (eu)' : '') + '</button>').join('') + '</div>';
    const lvlBase = 10 * Math.pow(s.level - 1, 2), lvlNext = 10 * Math.pow(s.level, 2);
    const xpP = Math.round(((s.xp - lvlBase) / (lvlNext - lvlBase)) * 100);
    let h = '<div class="row spread"><h2 class="row">' + av(u, 40) + ' Painel de ' + u.name + '</h2>' + tabsU + '</div>';
    h += '<div class="grid g4">'
      + kpi('Dias estudados', s.studied + '<small class="muted" style="font-size:.9rem">/' + D.TOTAL_DAYS + '</small>')
      + kpi('Sequência atual', ic('flame', 28) + ' ' + s.streak)
      + kpi('Questões feitas', s.done)
      + kpi('Acerto geral', s.acc === null ? '—' : Math.round(s.acc * 100) + '%')
      + kpi('Nota estimada na prova', s.est === null ? '—' : s.est.toFixed(1).replace('.', ',') + '<small class="muted" style="font-size:.9rem">/' + (s.estCover === 60 ? '60' : s.estCover + ' pts') + '</small>')
      + kpi('Pomodoros', s.pomo)
      + '</div>';
    if (!s.done) h += '<div class="card empty">Ainda sem questões registradas. Registre na aba <b>Hoje</b> e os gráficos aparecem aqui.</div>';

    h += '<div class="grid g2">';
    h += '<div class="card rpg"><h3>Ficha de personagem</h3><div class="lvl"><div class="n">' + s.level + '<small>NÍVEL</small></div><div style="flex:1"><div class="b">' + St.titleOf(s.level) + '</div><div class="small muted">' + s.xp + ' XP · próximo nível em ' + (lvlNext - s.xp) + ' XP</div><div class="bar xpbar" style="margin-top:6px;--c:' + u.color + '"><i style="width:' + xpP + '%"></i></div></div></div>'
      + '<div class="chartbox tall"><canvas id="c-radar" role="img" aria-label="Gráfico de radar com o nível de acerto em cada área do concurso"></canvas></div>'
      + '<p class="tiny muted">Cada ponta é o % de acerto numa área da prova. Pontilhado = meta de 80%. XP = dias estudados, questões feitas e certas e pomodoros.</p></div>';
    h += '<div class="card"><h3>Nível de acertos</h3><div class="grid" style="grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">'
      + '<div><div class="chartbox sm"><canvas id="c-p-all" role="img" aria-label="Pizza geral de acertos e erros"></canvas></div><p class="tiny muted" style="text-align:center">Geral</p></div>'
      + Object.keys(D.DISCS).map((k) => '<div><div class="chartbox sm"><canvas id="c-p-' + k + '" role="img" aria-label="Pizza de acertos e erros em ' + D.DISCS[k].name + '"></canvas></div><p class="tiny muted" style="text-align:center">' + D.DISCS[k].short + '</p></div>').join('')
      + '</div></div>';
    h += '</div>';

    h += '<div class="grid g2"><div class="card"><h3>Onde mais erro (qtd. de erros)</h3><div class="chartbox"><canvas id="c-err" role="img" aria-label="Assuntos com mais erros"></canvas></div></div>'
      + '<div class="card"><h3>Onde mais acerto (% · mín. 5 questões)</h3><div class="chartbox"><canvas id="c-hit" role="img" aria-label="Assuntos com maior percentual de acerto"></canvas></div></div></div>';
    h += '<div class="card"><h3>Questões por dia do plano</h3><div class="chartbox"><canvas id="c-day" role="img" aria-label="Questões certas e erradas por dia"></canvas></div></div>';

    // tabela por assunto
    const rows = D.TOPICS.filter((t) => s.byTopic[t.id]).sort((a, b) => (s.byTopic[a.id].right / s.byTopic[a.id].done) - (s.byTopic[b.id].right / s.byTopic[b.id].done));
    h += '<details class="card"><summary class="b">Tabela de acerto por assunto (' + rows.length + ')</summary><div class="tscroll" style="margin-top:10px"><table><thead><tr><th>Assunto</th><th>Matéria</th><th class="n">Feitas</th><th class="n">Certas</th><th class="n">%</th></tr></thead><tbody>'
      + (rows.length ? rows.map((t) => { const b = s.byTopic[t.id]; return '<tr><td>' + esc(t.s) + '</td><td>' + D.DISCS[t.disc].short + '</td><td class="n">' + b.done + '</td><td class="n">' + b.right + '</td><td class="n b">' + pctTxt(b.right, b.done) + '</td></tr>'; }).join('') : '<tr><td colspan="5" class="muted">Sem dados ainda.</td></tr>')
      + '</tbody></table></div></details>';
    el.innerHTML = h;

    // ---- gráficos ----
    chartDefaults();
    const good = cssv('--good'), bad = cssv('--bad');
    const donut = (id, o) => mkChart(id, {
      type: 'doughnut', plugins: [centerText],
      data: { labels: ['Certas', 'Erradas'], datasets: [{ data: o.done ? [o.right, o.done - o.right] : [0, 1], backgroundColor: o.done ? [good, bad] : [cssv('--line'), cssv('--line')], borderWidth: 0 }] },
      options: { cutout: '64%', plugins: { legend: { display: false }, centerText: { text: o.done ? Math.round((o.right / o.done) * 100) + '%' : '—', sub: o.done ? o.right + '/' + o.done : '', size: 22 }, tooltip: { enabled: !!o.done } } },
    });
    donut('c-p-all', { done: s.done, right: s.right });
    Object.keys(D.DISCS).forEach((k) => donut('c-p-' + k, s.byDisc[k]));

    const ex = Object.keys(D.EIXOS);
    mkChart('c-radar', {
      type: 'radar',
      data: {
        labels: ex.map((k) => D.EIXOS[k]),
        datasets: [
          { label: u.name, data: ex.map((k) => (s.byEixo[k].done ? Math.round((s.byEixo[k].right / s.byEixo[k].done) * 100) : 0)), backgroundColor: u.color + '44', borderColor: u.color, pointBackgroundColor: u.color, borderWidth: 2 },
          { label: 'Meta 80%', data: ex.map(() => 80), borderColor: cssv('--muted'), borderDash: [5, 4], pointRadius: 0, backgroundColor: 'transparent', borderWidth: 1 },
        ],
      },
      options: { scales: { r: { min: 0, max: 100, ticks: { stepSize: 25, backdropColor: 'transparent', showLabelBackdrop: false }, pointLabels: { font: { size: 11 } } } }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => c.datasetIndex === 0 ? c.parsed.r + '% (' + s.byEixo[ex[c.dataIndex]].done + ' questões)' : 'Meta 80%' } } } },
    });

    const withData = D.TOPICS.filter((t) => s.byTopic[t.id]);
    const errs = withData.map((t) => ({ t, e: s.byTopic[t.id].done - s.byTopic[t.id].right })).filter((x) => x.e > 0).sort((a, b) => b.e - a.e).slice(0, 8);
    const hits = withData.filter((t) => s.byTopic[t.id].done >= 5).map((t) => ({ t, p: Math.round((s.byTopic[t.id].right / s.byTopic[t.id].done) * 100) })).sort((a, b) => b.p - a.p).slice(0, 8);
    const hbar = (id, items, key, color, max, fmt) => mkChart(id, {
      type: 'bar',
      data: { labels: items.map((x) => x.t.s), datasets: [{ data: items.map((x) => x[key]), backgroundColor: color, borderRadius: 6 }] },
      options: { indexAxis: 'y', scales: { x: { beginAtZero: true, max: max, grid: { display: false } }, y: { grid: { display: false }, ticks: { autoSkip: false, font: { size: 11 } } } }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => fmt(c.parsed.x) } } } },
    });
    hbar('c-err', errs, 'e', bad, undefined, (v) => v + ' erros');
    hbar('c-hit', hits, 'p', good, 100, (v) => v + '% de acerto');

    const dn = D.DAYS.filter((d) => s.byDay[d.n]);
    mkChart('c-day', {
      type: 'bar',
      data: { labels: dn.map((d) => 'D' + d.n), datasets: [
        { label: 'Certas', data: dn.map((d) => s.byDay[d.n].right), backgroundColor: good, borderRadius: 4 },
        { label: 'Erradas', data: dn.map((d) => s.byDay[d.n].done - s.byDay[d.n].right), backgroundColor: bad, borderRadius: 4 },
      ] },
      options: { scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, beginAtZero: true } }, plugins: { legend: { position: 'bottom' } } },
    });
  }
  const kpi = (l, v) => '<div class="card kpi"><span class="v">' + v + '</span><span class="l">' + l + '</span></div>';

  // ---------- tela: RANKING ----------
  function renderRank() {
    killCharts();
    const el = $('#v-rank');
    const all = USERS().map((u) => ({ u, s: St.stats(u.id) })).sort((a, b) => b.s.xp - a.s.xp);
    const lead = all[0], second = all[1];
    let h = '<div class="row spread"><h2>Ranking da turma</h2></div>';
    if (lead.s.xp > 0) {
      const diff = lead.s.xp - second.s.xp;
      h += '<div class="card hero"><p class="msg" style="margin-top:0">' + (diff === 0 ? 'Empate técnico no topo! Quem estudar mais um bloco hoje assume a liderança.' : av(lead.u, 28) + ' <b>' + lead.u.name + '</b> lidera por ' + diff + ' XP. ' + second.u.name + ' ainda alcança, é só estudar hoje!') + '</p></div>';
    } else h += '<div class="card hero"><p class="msg" style="margin-top:0">A corrida vai começar! Quem marcar o primeiro dia estudado sai na frente.</p></div>';

    h += '<div class="pod">' + all.map((x, i) => {
      const s = x.s;
      return '<div class="pc" style="--c:' + x.u.color + '"><div class="row spread"><span>' + (s.xp > 0 ? UI.medal(i + 1) : ic('flag', 30)) + '</span><span class="chip gray">Nível ' + s.level + ' · ' + St.titleOf(s.level) + '</span></div>'
        + '<h3 class="row" style="margin-top:6px">' + av(x.u, 44) + ' ' + x.u.name + '</h3><div class="big" style="color:' + x.u.color + '">' + s.studied + '<small class="muted" style="font-size:1rem"> dias estudados</small></div>'
        + '<div class="small stl" style="margin-top:8px"><span>' + ic('flame', 16) + ' sequência ' + s.streak + ' (recorde ' + s.best + ')</span><span>' + ic('note', 16) + ' ' + s.done + ' questões · ' + pctTxt(s.right, s.done) + ' de acerto</span><span>' + ic('timer', 16) + ' ' + s.pomo + ' pomodoros</span><span>' + ic('star', 16) + ' ' + s.xp + ' XP</span></div></div>';
    }).join('') + '</div>';

    // corrida
    h += '<div class="card"><h3>A corrida dos 45 dias</h3><div class="race" style="margin-top:10px">'
      + all.map((x) => { const p = Math.min(100, (x.s.studied / D.TOTAL_DAYS) * 100); return '<div><div class="row spread small"><b>' + x.u.name + '</b><span class="muted">' + x.s.studied + ' de ' + D.TOTAL_DAYS + ' dias</span></div><div class="rtrack" style="--c:' + x.u.color + '"><div class="mk" style="left:' + (D.STUDY_DAYS / D.TOTAL_DAYS) * 100 + '%"></div><div class="fill" style="width:' + p + '%"></div><div class="racer" style="left:' + Math.max(4, Math.min(96, p)) + '%">' + av(x.u, 30) + '</div></div></div>'; }).join('')
      + '</div><p class="tiny muted" style="margin-top:8px">A linha roxa marca o dia 30: fim do conteúdo novo. Depois dela, é revisão e questões.</p></div>';

    // mural
    h += '<div class="card"><h3>Mural de dias estudados</h3><div class="mural" style="margin-top:10px">'
      + USERS().map((u) => { const m = St.stats(u.id).studiedMap; return '<div class="mrow"><b class="small">' + u.name + '</b><div class="cells" style="--c:' + u.color + '">' + D.DAYS.map((d) => '<span class="cell ' + (m[d.n] ? 'on' : '') + (d.n === D.STUDY_DAYS ? ' cut' : '') + '" title="Dia ' + d.n + ' · ' + fmtDay(d.date) + (m[d.n] ? ' · estudado' : '') + '"></span>').join('') + '</div></div>'; }).join('')
      + '</div></div>';

    h += '<div class="grid g2"><div class="card"><h3>Radar da turma</h3><div class="chartbox tall"><canvas id="c-rr" role="img" aria-label="Radar comparando acertos por área entre Luis, Iris e William"></canvas></div></div>'
      + '<div class="card"><h3>Acerto por matéria</h3><div class="chartbox tall"><canvas id="c-rd" role="img" aria-label="Barras de acerto por matéria para cada pessoa"></canvas></div></div></div>';

    h += '<div class="card"><h3>Comparativo</h3><div class="tscroll" style="margin-top:8px"><table><thead><tr><th></th>' + all.map((x) => '<th class="n" style="color:' + x.u.color + '">' + x.u.name + '</th>').join('') + '</tr></thead><tbody>'
      + cmp('Dias estudados', all, (s) => s.studied) + cmp('Sequência atual', all, (s) => s.streak) + cmp('Questões feitas', all, (s) => s.done)
      + cmp('Acerto geral', all, (s) => (s.acc === null ? '—' : Math.round(s.acc * 100) + '%'), true)
      + Object.keys(D.DISCS).map((k) => cmp('Acerto · ' + D.DISCS[k].short, all, (s) => pctTxt(s.byDisc[k].right, s.byDisc[k].done), true)).join('')
      + cmp('Nota estimada', all, (s) => (s.est === null ? '—' : s.est.toFixed(1).replace('.', ',')), true) + cmp('Pomodoros', all, (s) => s.pomo) + cmp('XP', all, (s) => s.xp)
      + '</tbody></table></div><p class="tiny muted" style="margin-top:6px">Nota estimada = % de acerto em cada matéria × nº de questões da prova (Técnicos 30, Português 15, Matemática 15).</p></div>';
    el.innerHTML = h;

    chartDefaults();
    const ex = Object.keys(D.EIXOS);
    mkChart('c-rr', {
      type: 'radar',
      data: { labels: ex.map((k) => D.EIXOS[k]), datasets: USERS().map((u) => { const s = St.stats(u.id); return { label: u.name, data: ex.map((k) => (s.byEixo[k].done ? Math.round((s.byEixo[k].right / s.byEixo[k].done) * 100) : 0)), borderColor: u.color, backgroundColor: u.color + '22', pointBackgroundColor: u.color, borderWidth: 2 }; }) },
      options: { scales: { r: { min: 0, max: 100, ticks: { stepSize: 25, backdropColor: 'transparent', showLabelBackdrop: false }, pointLabels: { font: { size: 10 } } } }, plugins: { legend: { position: 'bottom' } } },
    });
    mkChart('c-rd', {
      type: 'bar',
      data: { labels: Object.keys(D.DISCS).map((k) => D.DISCS[k].short), datasets: USERS().map((u) => { const s = St.stats(u.id); return { label: u.name, data: Object.keys(D.DISCS).map((k) => (s.byDisc[k].done ? Math.round((s.byDisc[k].right / s.byDisc[k].done) * 100) : 0)), backgroundColor: u.color, borderRadius: 6 }; }) },
      options: { scales: { y: { beginAtZero: true, max: 100, ticks: { callback: (v) => v + '%' } }, x: { grid: { display: false } } }, plugins: { legend: { position: 'bottom' } } },
    });
  }
  function cmp(label, all, fn) { return '<tr><td>' + label + '</td>' + all.map((x) => '<td class="n b">' + fn(x.s) + '</td>').join('') + '</tr>'; }

  // ---------- tela: AJUSTES ----------
  function renderConfig() {
    const el = $('#v-config');
    const S = St.state;
    const sy = St.sync;
    const dot = sy.status === 'ok' ? 'var(--good)' : sy.status === 'error' ? 'var(--bad)' : 'var(--muted)';
    const gone = St.removedProfiles();
    const tm = themeMode();
    let h = '<div class="card"><h3>Aparência</h3><div class="seg" role="group" aria-label="Tema" style="margin-top:10px">'
      + [['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Noturno']].map((x) => '<button data-theme="' + x[0] + '" aria-pressed="' + (tm === x[0]) + '">' + ic(x[0] === 'auto' ? 'auto' : x[0] === 'light' ? 'sun' : 'moon', 16) + ' ' + x[1] + '</button>').join('') + '</div>'
      + '<p class="small muted" style="margin-top:8px">Automático segue o modo claro/escuro do seu aparelho.</p></div>'
      + '<div class="card"><h3>Perfis</h3><div class="plist">' + USERS().map((u) => '<div class="prow" style="--c:' + u.color + '">' + av(u, 42) + '<span class="pn">' + u.name + (u.id === S.me ? ' <span class="chip">você</span>' : '') + '</span><button class="btn sm" data-editprof="' + u.id + '">' + ic('pen', 14) + ' Editar</button><button class="btn sm danger" data-delprof="' + u.id + '">Excluir</button></div>').join('') + '</div>'
      + '<div class="row" style="margin-top:12px"><button class="btn pri" data-newprof="1">' + ic('plus', 16) + ' Novo perfil</button></div>'
      + (gone.length ? '<h4 style="margin:18px 0 8px;font-size:.9rem" class="muted">Perfis excluídos</h4><div class="plist">' + gone.map((u) => '<div class="prow gone">' + av(u, 36) + '<span class="pn">' + u.name + '</span><button class="btn sm" data-restprof="' + u.id + '">Restaurar</button></div>').join('') + '</div>' : '')
      + '<p class="small muted" style="margin-top:12px">Máx. ' + St.MAX_ACTIVE + ' perfis ativos. Excluir tira o perfil da lista de todos, mas o progresso fica guardado: dá para restaurar aqui.</p></div>'
      + '<div class="card"><h3>Sincronizar entre todos</h3>'
      + '<p class="small muted" style="margin-top:4px">Seus dados <b>sempre</b> são salvos neste aparelho. Para Luis, Iris e William verem o progresso um do outro (em celulares diferentes), os três digitam o <b>mesmo código da turma</b> abaixo. Escolha algo difícil de adivinhar: ele funciona como senha.</p>'
      + '<div class="row" style="margin-top:12px"><input class="field" id="room" style="flex:1;min-width:200px" maxlength="40" placeholder="ex.: luis-iris-will-ibge-x7k2" value="' + esc(S.room) + '" autocomplete="off" autocapitalize="off"><button class="btn pri" id="room-save">Conectar</button></div>'
      + '<p class="small" style="margin-top:10px"><span class="dot" style="background:' + dot + '"></span> ' + esc(sy.msg) + ' <button class="btn sm" id="sync-now" style="margin-left:6px">Sincronizar agora</button></p></div>';

    h += '<div class="card"><h3>Datas do edital</h3><div class="tscroll"><table><tbody>' + D.EDITAL_DATAS.map((x) => '<tr><td class="b" style="white-space:nowrap">' + fmtBR(x[0]) + '</td><td>' + x[1] + '</td></tr>').join('') + '</tbody></table></div>'
      + '<p class="tiny muted" style="margin-top:6px">Confira sempre o edital 03/2026 no site da Fundação Cesgranrio.</p></div>';

    h += '<div class="card"><h3>Backup dos dados</h3><p class="small muted" style="margin-top:4px">Baixe uma cópia de segurança de vez em quando. Dá para restaurar em qualquer aparelho.</p>'
      + '<div class="row" style="margin-top:10px"><button class="btn" id="bk-exp">Baixar backup</button><label class="btn" style="cursor:pointer">Restaurar backup<input type="file" id="bk-imp" accept="application/json,.json" hidden></label></div></div>';

    h += '<div class="card"><h3>Como somar pontos (XP)</h3><p class="small">Dia estudado: <b>20 XP</b> · cada questão feita: <b>1 XP</b> · cada acerto: <b>+1 XP</b> · cada pomodoro: <b>3 XP</b>. Vale pular um dia e recuperar depois: marque como estudado quando fizer.</p></div>';

    if (S.me) h += '<div class="card"><h3>Zerar meus dados</h3><p class="small muted" style="margin-top:4px">Apaga só os registros de <b>' + userById(S.me).name + '</b> neste aparelho (e na nuvem, se conectado). Não tem volta.</p><button class="btn danger" id="reset-me" style="margin-top:10px">Zerar meus dados</button></div>';
    el.innerHTML = h;
  }

  // ---------- modal de perfil ----------
  function showPicker() {
    const m = $('#modal');
    m.hidden = false;
    m.innerHTML = '<div class="box" role="dialog" aria-modal="true" aria-labelledby="pk-t"><h2 id="pk-t">Quem está estudando?</h2><p class="muted small" style="margin-top:4px">Escolha seu perfil. Você pode trocar a qualquer momento no topo da página.</p><div class="pickers">'
      + USERS().map((u) => '<button style="--c:' + u.color + '" data-pick="' + u.id + '">' + av(u, 52) + '<span>' + u.name + '</span></button>').join('')
      + (USERS().length < St.MAX_ACTIVE ? '<button class="newp" data-newprof="1">' + ic('plus', 22) + '<span>Novo perfil</span></button>' : '') + '</div></div>';
  }

  // ---------- editor de perfil ----------
  let ed = null;
  const syncName = () => { const n = $('#pf-name'); if (n && ed) ed.name = n.value; };
  function openEditor(mode, id) {
    const me = id || meId();
    if (mode === 'edit' && me && St.profile(me)) { const p = userById(me); ed = { mode, id: me, name: p.name, color: p.color, avatar: Object.assign({}, p.avatar) }; }
    else {
      const used = USERS().map((u) => u.color);
      ed = { mode: 'new', id: null, name: '', color: UI.COLORS.find((c) => used.indexOf(c) < 0) || UI.COLORS[0], avatar: { t: UI.TYPES[Math.floor(Math.random() * UI.TYPES.length)], c: null, s: null } };
    }
    renderEditor();
    setTimeout(() => { const n = $('#pf-name'); if (n) n.focus(); }, 30);
  }
  function renderEditor() {
    const m = $('#modal'); m.hidden = false;
    const a = ed.avatar; const isP = UI.PEOPLE.indexOf(a.t) >= 0;
    const sw = (arr, attr, cur) => arr.map((c) => '<button class="swb" style="--s:' + c + '" data-' + attr + '="' + c + '" aria-pressed="' + (cur === c) + '" aria-label="cor ' + c + '"></button>').join('');
    m.innerHTML = '<div class="box wide" role="dialog" aria-modal="true" aria-labelledby="pf-t"><h2 id="pf-t">' + (ed.mode === 'new' ? 'Novo perfil' : 'Editar perfil') + '</h2>'
      + '<div class="pf-top">' + UI.avatar(a, 96, ed.color) + '<label class="grow small b">Nome<input id="pf-name" class="field" maxlength="16" value="' + esc(ed.name) + '" placeholder="Seu nome" autocomplete="off"></label></div>'
      + '<h4>Escolha seu personagem</h4><div class="av-grid">'
      + UI.TYPES.map((t) => '<button class="av-opt" data-avt="' + t + '" aria-pressed="' + (a.t === t) + '" title="' + UI.NAMES[t] + '">' + UI.avatar({ t, c: a.t === t ? a.c : null, s: a.s }, 54, ed.color) + '<span>' + UI.NAMES[t] + '</span></button>').join('') + '</div>'
      + '<h4>' + (isP ? 'Cor do cabelo / boné' : 'Cor do personagem') + '</h4><div class="sw"><button class="swb auto" data-avc="" aria-pressed="' + (!a.c) + '">Padrão</button>' + sw(UI.SWATCH, 'avc', a.c) + '</div>'
      + (isP ? '<h4>Tom de pele</h4><div class="sw">' + sw(UI.SKINS, 'avs', a.s) + '</div>' : '')
      + '<h4>Sua cor no ranking e nos gráficos</h4><div class="sw">' + sw(UI.COLORS, 'pcol', ed.color) + '</div>'
      + '<div class="row spread" style="margin-top:18px">' + (ed.mode === 'edit' ? '<button class="btn danger sm" data-pfdel="1">Excluir perfil</button>' : '<span></span>')
      + '<span class="row"><button class="btn" data-pfcancel="1">Cancelar</button><button class="btn pri" data-pfsave="1">Salvar</button></span></div></div>';
  }
  function closeEditor() { ed = null; $('#modal').hidden = true; render(); }

  function askDelete(id) {
    const p = St.profile(id);
    if (!p) return;
    if (!window.confirm('Excluir o perfil "' + p.name + '"?\n\nEle some da lista de todos. O progresso fica guardado e dá para restaurar em Ajustes.')) return;
    St.removeProfile(id);
    ed = null; $('#modal').hidden = true; viewDay = null; panelUser = null;
    render(); toast('Perfil excluído. Restaure em Ajustes se precisar.');
  }

  // ---------- tema claro / noturno ----------
  const THEME_KEY = 'ibge-theme';
  function themeMode() { try { const v = localStorage.getItem(THEME_KEY); return v === 'light' || v === 'dark' ? v : 'auto'; } catch (_) { return 'auto'; } }
  function setTheme(mode) {
    const r = document.documentElement;
    if (mode === 'auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', mode);
    try { if (mode === 'auto') localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, mode); } catch (_) { /* ignore */ }
    const dark = mode === 'dark' || (mode === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', dark ? '#0f2a1e' : '#2e9e6b');
    render();
  }

  // ---------- extras visuais ----------
  function heroArt() {
    let rows = '';
    for (let i = 0; i < 9; i++) rows += '<path d="M' + (200 + (i - 4) * 12) + ' 120 L' + (60 + i * 38) + ' 160" stroke="var(--row)" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
    return '<svg class="hero-art" viewBox="0 0 400 160" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">'
      + '<circle class="sun" cx="330" cy="40" r="22" fill="#ffd166"/>'
      + '<g class="cloud" fill="#fff" opacity=".85"><ellipse cx="230" cy="34" rx="22" ry="8"/><ellipse cx="248" cy="28" rx="14" ry="8"/><ellipse cx="212" cy="30" rx="12" ry="6"/></g>'
      + '<g class="cloud c2" fill="#fff" opacity=".7"><ellipse cx="120" cy="52" rx="18" ry="6"/><ellipse cx="134" cy="47" rx="11" ry="6"/></g>'
      + '<path d="M0 118 Q70 78 150 106 T300 98 T400 110 V160 H0Z" fill="var(--hill1)"/>'
      + '<path d="M0 138 Q100 108 210 128 T400 124 V160 H0Z" fill="var(--hill2)"/>' + rows + '</svg>';
  }
  function confetti() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = document.createElement('div'); box.className = 'confetti';
    const cols = ['#2e9e6b', '#f5b82e', '#2f7de1', '#d6409f', '#7c5cd6', '#e0552b'];
    for (let i = 0; i < 42; i++) {
      const p = document.createElement('i');
      p.style.cssText = '--x:' + Math.round(Math.random() * 100) + '%;--c:' + cols[i % cols.length] + ';--d:' + (Math.random() * 0.5).toFixed(2) + 's;--r:' + Math.round(Math.random() * 360) + 'deg';
      box.appendChild(p);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 2600);
  }

  // ---------- render geral ----------
  function render() {
    renderHeader();
    if (ed) return;
    if (!meId()) { showPicker(); return; }
    $('#modal').hidden = true;
    $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    ['hoje', 'cron', 'painel', 'rank', 'config'].forEach((k) => { $('#v-' + k).hidden = k !== tab; });
    if (tab !== 'painel' && tab !== 'rank') killCharts();
    if (tab === 'hoje') renderHoje();
    else if (tab === 'cron') renderCron();
    else if (tab === 'painel') renderPainel();
    else if (tab === 'rank') renderRank();
    else if (tab === 'config') renderConfig();
  }

  // ---------- eventos ----------
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button, label');
    if (!t) return;
    const me = meId();
    if (t.dataset.newprof) { openEditor('new'); return; }
    if (t.dataset.editprof) { openEditor('edit', t.dataset.editprof); return; }
    if (t.dataset.delprof) { askDelete(t.dataset.delprof); return; }
    if (t.dataset.restprof) { const r = St.restoreProfile(t.dataset.restprof); toast(r.err || 'Perfil restaurado!'); return; }
    if (t.dataset.theme) { setTheme(t.dataset.theme); return; }
    if (t.id === 'theme') { const o = ['auto', 'light', 'dark']; setTheme(o[(o.indexOf(themeMode()) + 1) % 3]); return; }
    if (ed) {
      if (t.dataset.avt) { syncName(); if (ed.avatar.t !== t.dataset.avt) ed.avatar = { t: t.dataset.avt, c: null, s: ed.avatar.s }; renderEditor(); return; }
      if (t.dataset.avc !== undefined) { syncName(); ed.avatar.c = t.dataset.avc || null; renderEditor(); return; }
      if (t.dataset.avs !== undefined) { syncName(); ed.avatar.s = t.dataset.avs || null; renderEditor(); return; }
      if (t.dataset.pcol) { syncName(); ed.color = t.dataset.pcol; renderEditor(); return; }
      if (t.dataset.pfcancel) { closeEditor(); return; }
      if (t.dataset.pfsave) {
        syncName();
        const r = ed.mode === 'new' ? St.addProfile(ed) : St.updateProfile(ed.id, { name: ed.name, color: ed.color, avatar: ed.avatar });
        if (r.err) { toast(r.err); return; }
        const wasNew = ed.mode === 'new'; if (wasNew) { viewDay = null; panelUser = null; } ed = null; $('#modal').hidden = true; render();
        toast(wasNew ? 'Perfil criado! Bons estudos.' : 'Perfil atualizado.'); return;
      }
      if (t.dataset.pfdel) { askDelete(ed.id); return; }
    }
    if (t.dataset.pick) { viewDay = null; panelUser = null; St.setMe(t.dataset.pick); toast('Bem-vindo(a), ' + userById(t.dataset.pick).name + '!'); return; }
    if (t.dataset.who) { viewDay = null; panelUser = null; St.setMe(t.dataset.who); return; }
    if (t.dataset.tab) { tab = t.dataset.tab; render(); window.scrollTo({ top: 0 }); return; }
    if (t.dataset.go) { viewDay = Number(t.dataset.go); tab = 'hoje'; render(); window.scrollTo({ top: 0 }); return; }
    if (t.dataset.nav) { viewDay = (viewDay || 1) + Number(t.dataset.nav); render(); return; }
    if (t.dataset.gopend) { const p = St.firstPending(me); if (p) { viewDay = p; render(); window.scrollTo({ top: 0 }); } return; }
    if (t.dataset.panel) { panelUser = t.dataset.panel; render(); return; }
    if (t.dataset.plan) { St.patchDay(me, viewDay, { plan: t.dataset.plan }); return; }
    if (t.dataset.studied) {
      const on = t.dataset.studied === '1';
      St.setStudied(me, viewDay, on);
      if (on) confetti();
      if (on) toast(D.DAYS[viewDay - 1].date < today() ? 'Dia recuperado! Isso conta pra você.' : 'Dia marcado! Mais um tijolo na aprovação.');
      return;
    }
    if (t.dataset.dellog) { St.delLog(me, t.dataset.dellog); toast('Registro apagado.'); return; }
    if (t.dataset.reg !== undefined) {
      const box = t.closest('.item');
      const day = D.DAYS[viewDay - 1];
      const it = day.items[Number(t.dataset.reg)];
      const topic = it.topic || $('.r-topic', box).value;
      const err = St.addLog(me, viewDay, topic, $('.r-done', box).value, $('.r-right', box).value || 0);
      if (err) toast(err); else toast('Registrado! Continue assim.');
      return;
    }
    if (t.id === 't-go') { if (timer.running) timerPause(); else timerStart(); return; }
    if (t.id === 't-skip') { timerSkip(); return; }
    if (t.id === 't-reset') { timerReset(); return; }
    if (t.id === 'room-save') { St.setRoom($('#room').value); toast($('#room').value ? 'Conectando…' : 'Sincronização desligada.'); return; }
    if (t.id === 'sync-now') { St.pull(true); return; }
    if (t.id === 'bk-exp') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([St.exportJSON()], { type: 'application/json' }));
      a.download = 'backup-cronograma-ibge-' + today() + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); return;
    }
    if (t.id === 'reset-me') {
      if (window.confirm('Apagar TODOS os seus registros? Isso não tem volta.')) { St.resetUser(me); toast('Dados zerados.'); }
    }
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'note') { St.patchDay(meId(), viewDay, { note: e.target.value.slice(0, 600) }); }
    if (e.target.id === 'bk-imp' && e.target.files[0]) {
      const r = new FileReader();
      r.onload = () => { try { St.importJSON(String(r.result)); toast('Backup restaurado!'); } catch (_) { toast('Arquivo de backup inválido.'); } };
      r.readAsText(e.target.files[0]);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'room') { e.preventDefault(); $('#room-save').click(); }
    if (e.key === 'Enter' && e.target.id === 'pf-name') { e.preventDefault(); const b = $('[data-pfsave]'); if (b) b.click(); }
    if (e.key === 'Escape' && ed) closeEditor();
  });

  // ---------- início ----------
  const TABICON = { hoje: 'target', cron: 'calendar', painel: 'chart', rank: 'trophy', config: 'sliders' };
  $$('#tabs button').forEach((b) => { b.innerHTML = ic(TABICON[b.dataset.tab], 18) + '<span>' + b.textContent + '</span>'; });
  $('.logo').innerHTML = ic('check', 22);
  try { const mq = window.matchMedia('(prefers-color-scheme: dark)'); const f = () => { if (themeMode() === 'auto') setTheme('auto'); }; if (mq.addEventListener) mq.addEventListener('change', f); } catch (_) { /* ignore */ }
  St.load();
  St.onChange((kind) => {
    if (kind === 'sync') { if (tab === 'config') renderConfig(); return; }
    if (kind === 'remote') {
      const a = document.activeElement;
      if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return; // não atrapalha quem está digitando
    }
    render();
  });
  window.addEventListener('beforeunload', () => St.saveNow());
  render();
  St.startAutoSync();
  if (St.state.room) St.pull(true);
  setInterval(renderHeader, 60000);
})();
