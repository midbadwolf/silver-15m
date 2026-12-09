// Optional Cloudflare Worker: a CORS proxy limited to the feeds the Silver 15m app uses.
// The app only uses it when a direct request fails (e.g. Yahoo and Reddit, which block browsers).
// Deploy: dash.cloudflare.com → Workers → Create → paste this → Deploy.
// Then in the app's Settings set "CORS proxy prefix" to: https://<your-worker>.workers.dev/?url=
const ALLOWED = [
  'api.coinbase.com', 'fapi.binance.com', 'api.hyperliquid.xyz', 'api.bybit.com', 'www.okx.com', 'api.bitget.com',
  'api.gold-api.com', 'api.coingecko.com', 'query1.finance.yahoo.com', 'www.reddit.com', 'discord.com',
];
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type,Accept' };

export default {
  async fetch(req) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    let u;
    try { u = new URL(new URL(req.url).searchParams.get('url')); } catch { return new Response('bad url', { status: 400, headers: CORS }); }
    if (u.protocol !== 'https:' || !ALLOWED.includes(u.hostname)) return new Response('host not allowed', { status: 403, headers: CORS });
    const init = { method: req.method, headers: { 'User-Agent': 'Mozilla/5.0 (silver15m)', Accept: 'application/json' } };
    if (req.method === 'POST') { init.body = await req.text(); init.headers['Content-Type'] = 'application/json'; }
    const r = await fetch(u, init);
    const h = new Headers(r.headers);
    for (const [k, v] of Object.entries(CORS)) h.set(k, v);
    h.set('Cache-Control', 'no-store');
    return new Response(r.body, { status: r.status, headers: h });
  },
};
