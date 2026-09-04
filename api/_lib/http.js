const STATIC_ALLOWED_ORIGINS = new Set([
  'https://restaurantailab.github.io',
]);

function selfOrigins(req) {
  const origins = new Set();
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (host) origins.add(`https://${host}`);
  if (process.env.VERCEL_URL) origins.add(`https://${process.env.VERCEL_URL}`);
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    origins.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }
  return origins;
}

export function resolveOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return null;
  if (STATIC_ALLOWED_ORIGINS.has(origin)) return origin;
  if (selfOrigins(req).has(origin)) return origin;
  return null;
}

export function applyCors(req, res, methods) {
  const origin = resolveOrigin(req);
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', `${methods}, OPTIONS`);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Max-Age', '86400');
  return origin;
}

export async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let raw = typeof req.body === 'string' ? req.body : '';
  if (!raw) {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    raw = Buffer.concat(chunks).toString('utf8');
  }
  if (!raw.trim()) return {};
  return JSON.parse(raw);
}
