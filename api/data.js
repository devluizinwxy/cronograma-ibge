/* Função serverless da Vercel: guarda o progresso de Luis, Iris e William.
   Usa um banco Redis (Upstash) pela API REST. As variáveis de ambiente são
   criadas automaticamente quando você conecta o Upstash Redis no painel da Vercel
   (Storage / Marketplace): KV_REST_API_URL + KV_REST_API_TOKEN
   (ou UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN).
   Sem elas, o site continua funcionando normalmente em modo local. */

const USERS = ['luis', 'iris', 'william'];
const MAX_BYTES = 300 * 1024;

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

const key = (room, user) => 'ibge:' + room + ':' + user;

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const c = cfg();
  if (!c) { res.status(501).json({ error: 'banco não configurado' }); return; }

  const room = String((req.query && req.query.room) || '').toLowerCase();
  if (!/^[a-z0-9_-]{3,40}$/.test(room)) { res.status(400).json({ error: 'código da turma inválido (3 a 40 letras/números)' }); return; }

  try {
    if (req.method === 'GET') {
      const vals = await redis(c, ['MGET'].concat(USERS.map((u) => key(room, u))));
      const users = {};
      USERS.forEach((u, i) => {
        try { users[u] = vals[i] ? JSON.parse(vals[i]) : null; } catch (e) { users[u] = null; }
      });
      res.status(200).json({ users });
      return;
    }
    if (req.method === 'POST') {
      let body = req.body;
      if (typeof body === 'string') body = JSON.parse(body);
      if (!body || !USERS.includes(body.user) || typeof body.data !== 'object' || body.data === null) {
        res.status(400).json({ error: 'dados inválidos' }); return;
      }
      const str = JSON.stringify(body.data);
      if (str.length > MAX_BYTES) { res.status(413).json({ error: 'dados grandes demais' }); return; }
      await redis(c, ['SET', key(room, body.user), str]);
      res.status(200).json({ ok: true });
      return;
    }
    res.setHeader('Allow', 'GET, POST');
    res.status(405).json({ error: 'método não permitido' });
  } catch (e) {
    res.status(502).json({ error: 'falha no banco' });
  }
};
