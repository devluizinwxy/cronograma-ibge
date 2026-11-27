/* Função serverless da Vercel: guarda perfis e progresso da turma.
   Usa Redis (Upstash) pela API REST. As variáveis de ambiente são criadas
   quando você conecta o Upstash Redis no painel da Vercel:
   KV_REST_API_URL + KV_REST_API_TOKEN (ou UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN).
   Sem elas, o site continua funcionando em modo local. */

const DEFAULT_IDS = ['luis', 'iris', 'william'];
const TYPES = ['fox', 'cat', 'dog', 'bear', 'bunny', 'panda', 'lion', 'owl', 'frog', 'penguin', 'robot', 'girl', 'boy', 'curly', 'cap'];
const ID_RE = /^[a-z0-9-]{2,30}$/;
const HEX = /^#[0-9a-fA-F]{6}$/;
const MAX_BYTES = 300 * 1024;
const MAX_PROFILES = 12;

function cfg() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
}

async function redis(c, command) {
  const r = await fetch(c.url, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + c.token, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  });
  if (!r.ok) throw new Error('redis ' + r.status);
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

const userKey = (room, id) => 'ibge:' + room + ':' + id;
const rosterKey = (room) => 'ibge:' + room + ':_roster';

function cleanProfile(p) {
  if (!p || typeof p !== 'object' || typeof p.id !== 'string' || !ID_RE.test(p.id)) return null;
  const name = String(p.name || '').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  if (!name) return null;
  const a = p.avatar && typeof p.avatar === 'object' ? p.avatar : {};
  return {
    id: p.id, name, color: HEX.test(p.color) ? p.color : '#2f7de1',
    avatar: { t: TYPES.includes(a.t) ? a.t : 'fox', c: HEX.test(a.c) ? a.c : null, s: HEX.test(a.s) ? a.s : null },
    ts: Number(p.ts) || 0, removed: !!p.removed,
  };
}

function parse(v) { try { return v ? JSON.parse(v) : null; } catch (e) { return null; } }

async function readRoster(c, room) {
  const list = parse(await redis(c, ['GET', rosterKey(room)]));
  return (Array.isArray(list) ? list : []).map(cleanProfile).filter(Boolean);
}

function mergeRoster(a, b) {
  const map = new Map();
  a.concat(b).forEach((p) => {
    const cur = map.get(p.id);
    if (!cur || p.ts > cur.ts) map.set(p.id, p);
  });
  return Array.from(map.values()).slice(0, MAX_PROFILES);
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const c = cfg();
  if (!c) { res.status(501).json({ error: 'banco não configurado' }); return; }

  const q = req.query || {};
  const room = String(q.room || '').toLowerCase();
  if (!/^[a-z0-9_-]{3,40}$/.test(room)) { res.status(400).json({ error: 'código da turma inválido (3 a 40 letras/números)' }); return; }

  try {
    if (req.method === 'GET') {
      const roster = await readRoster(c, room);
      const wanted = String(q.ids || '').split(',').filter((x) => ID_RE.test(x));
      const ids = Array.from(new Set(roster.map((p) => p.id).concat(wanted, DEFAULT_IDS))).slice(0, MAX_PROFILES + 3);
      const vals = await redis(c, ['MGET'].concat(ids.map((i) => userKey(room, i))));
      const users = {};
      ids.forEach((id, i) => { users[id] = parse(vals[i]); });
      res.status(200).json({ roster, users });
      return;
    }
    if (req.method === 'POST') {
      let body = req.body;
      if (typeof body === 'string') body = JSON.parse(body);
      if (!body || typeof body !== 'object') { res.status(400).json({ error: 'dados inválidos' }); return; }

      let roster = await readRoster(c, room);
      if (Array.isArray(body.roster)) {
        const incoming = body.roster.map(cleanProfile).filter(Boolean);
        roster = mergeRoster(roster, incoming);
        await redis(c, ['SET', rosterKey(room), JSON.stringify(roster)]);
      }
      if (body.user !== undefined) {
        const allowed = roster.map((p) => p.id).concat(DEFAULT_IDS);
        if (typeof body.user !== 'string' || !allowed.includes(body.user) || typeof body.data !== 'object' || body.data === null) {
          res.status(400).json({ error: 'dados inválidos' }); return;
        }
        const str = JSON.stringify(body.data);
        if (str.length > MAX_BYTES) { res.status(413).json({ error: 'dados grandes demais' }); return; }
        await redis(c, ['SET', userKey(room, body.user), str]);
      }
      res.status(200).json({ ok: true, roster });
      return;
    }
    res.setHeader('Allow', 'GET, POST');
    res.status(405).json({ error: 'método não permitido' });
  } catch (e) {
    res.status(502).json({ error: 'falha no banco' });
  }
};
