import { list, get } from '@vercel/blob';
import { applyCors } from './_lib/http.js';

const MAX_BLOBS = 1000;

async function readReview(pathname) {
  try {
    const result = await get(pathname, { access: 'private', useCache: false });
    if (!result || !result.stream) return null;
    const data = await new Response(result.stream).json();
    return { id: pathname, ...data };
  } catch (err) {
    console.error('blob get failed', pathname, err);
    return null;
  }
}

export default async function handler(req, res) {
  applyCors(req, res, 'GET');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, OPTIONS');
    res.status(405).json({ ok: false, error: 'method_not_allowed' });
    return;
  }

  try {
    const blobs = [];
    let cursor;
    do {
      const page = await list({ prefix: 'reviews/', limit: 500, cursor });
      blobs.push(...page.blobs);
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor && blobs.length < MAX_BLOBS);

    const reviews = await Promise.all(
      blobs.slice(0, MAX_BLOBS).map((blob) => readReview(blob.pathname))
    );

    const out = reviews
      .filter(Boolean)
      .sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));

    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json(out);
  } catch (err) {
    console.error('blob list failed', err);
    res.status(500).json({ ok: false, error: 'storage_failed' });
  }
}
