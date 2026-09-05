import { applyCors } from './_lib/http.js';
import { sql } from './_lib/db.js';

const MAX_ROWS = 1000;

export default async function handler(req, res) {
  applyCors(req, res, 'GET');
  res.setHeader('Cache-Control', 'no-store');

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
    const rows = await sql`
      SELECT id, case_id, score, my_recipe, condition, wrong_points, submitted_at
      FROM reviews
      ORDER BY submitted_at DESC, id DESC
      LIMIT ${MAX_ROWS}
    `;

    const out = rows.map((row) => ({
      id: String(row.id),
      caseId: row.case_id,
      score: row.score,
      myRecipe: row.my_recipe ?? '',
      condition: row.condition ?? '',
      wrongPoints: row.wrong_points ?? '',
      submittedAt: new Date(row.submitted_at).toISOString(),
    }));

    res.status(200).json(out);
  } catch (err) {
    console.error('select failed', err);
    res.status(500).json({ ok: false, error: 'storage_failed' });
  }
}
