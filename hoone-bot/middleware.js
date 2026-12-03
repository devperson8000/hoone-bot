// Serves hoone.net from your own Vercel domain (same-origin) so the bot page can
// read the game's canvas and send it key presses. Everything except /bot/* is proxied.
export const config = { matcher: ['/((?!bot/|bot$).*)'] };

const UP = 'https://hoone.net';

export default async function middleware(req) {
  const u = new URL(req.url);
  const h = new Headers(req.headers);
  h.set('host', 'hoone.net');
  h.set('accept-encoding', 'identity');
  if (h.get('origin')) h.set('origin', UP);
  if (h.get('referer')) h.set('referer', h.get('referer').replace(u.origin, UP));

  const init = { method: req.method, headers: h, redirect: 'manual' };
  if (!['GET', 'HEAD'].includes(req.method)) { init.body = req.body; init.duplex = 'half'; }

  const r = await fetch(UP + u.pathname + u.search, init);

  const out = new Headers(r.headers);
  ['content-security-policy', 'content-security-policy-report-only', 'x-frame-options',
   'content-length', 'content-encoding', 'set-cookie'].forEach((k) => out.delete(k));
  for (const c of (r.headers.getSetCookie ? r.headers.getSetCookie() : [])) {
    out.append('set-cookie', c.replace(/;\s*domain=[^;]+/i, ''));
  }
  const loc = out.get('location');
  if (loc) out.set('location', loc.replace(UP, u.origin));

  if ((r.headers.get('content-type') || '').includes('text/html')) {
    const tag = '<script src="/bot/inject.js"></script>';
    let html = await r.text();
    html = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => m + tag) : tag + html;
    return new Response(html, { status: r.status, headers: out });
  }
  return new Response(r.body, { status: r.status, headers: out });
}
