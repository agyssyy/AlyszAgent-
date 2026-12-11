// /api/zen — same-origin relay for https://opencode.ai/zen/*.
//
// opencode.ai sends no CORS headers on /zen/* and answers OPTIONS with 404,
// so a browser discards the fetch() reply before it reaches the app. The
// request never fails - the upstream answers - yet the page sees nothing but
// a blocked/failed fetch. Relaying over the same origin restores the body and
// lets the page keep its existing relative /zen/* request path.

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Accept,Authorization,x-opencode-client');
    return res.status(204).end();
  }

  // The handler may be mounted at /api/zen or /zen. Strip whichever prefix
  // is present so the upstream always sees /zen/v1/...
  const raw = req.url || '';
  const qi = raw.indexOf('?');
  const qs = qi >= 0 ? raw.slice(qi) : '';
  let path = (qi >= 0 ? raw.slice(0, qi) : raw).replace(/^\/+/, '');
  path = path.replace(/^(?:api\/)?zen\/?/, '');
  if (!path.startsWith('zen/')) path = 'zen/' + path;
  const upstreamUrl = path ? 'https://opencode.ai/' + path : 'https://opencode.ai/zen';

  const headers = {
    'Content-Type': req.headers['content-type'] || 'application/json',
    Accept: req.headers.accept || 'text/event-stream',
    // The public free tier authenticates with this literal token.
    Authorization: 'Bearer public',
    'x-opencode-client': req.headers['x-opencode-client'] || 'desktop'
  };

  let upstream;
  try {
    upstream = await fetch(upstreamUrl, {
      method: req.method,
      headers,
      body: req.method === 'GET' || req.method === 'HEAD' ? undefined : req.body
    });
  } catch (err) {
    res.setHeader('Content-Type', 'application/json');
    return res.status(502).json({ type: 'error', message: 'Upstream unreachable' });
  }

  const copy = {};
  for (const [k, v] of Object.entries(upstream.headers)) {
    if (['connection','keep-alive','transfer-encoding','content-length','content-encoding','date','server','cf-ray'].includes(k)) continue;
    copy[k] = v;
  }
  if (!copy['content-type']) copy['content-type'] = 'application/json';
  for (const [k, v] of Object.entries(copy)) res.setHeader(k, v);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.status(upstream.status);

  // Stream SSE chunks through as they arrive rather than buffering the
  // entire turn, which would make the reply appear all at once.
  if (!upstream.body) { res.end(); return; }
  try {
    const reader = upstream.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(Buffer.from(value));
    }
  } catch (err) {
    if (typeof res.destroy === 'function') res.destroy();
    else res.end();
    return;
  }
  res.end();
}
