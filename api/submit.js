import { applyCors, readJsonBody } from './_lib/http.js';
import { sql } from './_lib/db.js';

const MAX_ID = 200;
const MAX_TEXT = 5000;

function optionalText(value, field, errors) {
  if (value === undefined || value === null || value === '') return '';
  if (typeof value !== 'string') {
    errors.push(`${field} must be a string`);
    return '';
  }
  const trimmed = value.trim();
  if (trimmed.length > MAX_TEXT) {
    errors.push(`${field} must be ${MAX_TEXT} characters or fewer`);
    return '';
  }
  return trimmed;
}

export default async function handler(req, res) {
  applyCors(req, res, 'POST');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    res.status(405).json({ ok: false, error: 'method_not_allowed' });
    return;
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    res.status(400).json({ ok: false, error: 'invalid_json' });
    return;
  }

  const errors = [];

  const caseId = typeof body.caseId === 'string' ? body.caseId.trim() : '';
  if (!caseId) errors.push('caseId is required');
  else if (caseId.length > MAX_ID) errors.push(`caseId must be ${MAX_ID} characters or fewer`);

  const rawScore = body.score;
  let score = null;
  if (rawScore === undefined || rawScore === null || rawScore === '') {
    errors.push('score is required');
  } else {
    score = typeof rawScore === 'number' ? rawScore : Number(rawScore);
    if (!Number.isFinite(score)) errors.push('score must be a number');
    else if (!Number.isInteger(score)) errors.push('score must be an integer');
    else if (score < 0 || score > 10) errors.push('score must be between 0 and 10');
  }

  const myRecipe = optionalText(body.myRecipe, 'myRecipe', errors);
  const condition = optionalText(body.condition, 'condition', errors);
  const wrongPoints = optionalText(body.wrongPoints, 'wrongPoints', errors);

  if (errors.length) {
    res.status(400).json({ ok: false, error: 'validation_failed', details: errors });
    return;
  }

  try {
    const rows = await sql`
      INSERT INTO reviews (case_id, score, my_recipe, condition, wrong_points)
      VALUES (${caseId}, ${score}, ${myRecipe}, ${condition}, ${wrongPoints})
      RETURNING id, submitted_at
    `;
    const row = rows[0];
    res.status(200).json({
      ok: true,
      id: String(row.id),
      submittedAt: new Date(row.submitted_at).toISOString(),
    });
  } catch (err) {
    console.error('insert failed', err);
    res.status(500).json({ ok: false, error: 'storage_failed' });
  }
}
