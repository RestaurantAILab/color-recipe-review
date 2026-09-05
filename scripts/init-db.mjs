// テーブル作成用の一度きりのマイグレーション。
// 接続文字列は環境変数 DATABASE_URL から読み込む（`vercel env pull` で取得）。
import { neon } from '@neondatabase/serverless';

const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!connectionString) {
  console.error('DATABASE_URL is not set. Run `vercel env pull` and load .env.local first.');
  process.exit(1);
}

const sql = neon(connectionString);

await sql`
  CREATE TABLE IF NOT EXISTS reviews (
    id bigserial PRIMARY KEY,
    case_id text NOT NULL,
    score int NOT NULL CHECK (score >= 0 AND score <= 10),
    my_recipe text,
    condition text,
    wrong_points text,
    submitted_at timestamptz NOT NULL DEFAULT now()
  )
`;

await sql`CREATE INDEX IF NOT EXISTS reviews_submitted_at_idx ON reviews (submitted_at DESC)`;

const cols = await sql`
  SELECT column_name, data_type
  FROM information_schema.columns
  WHERE table_name = 'reviews'
  ORDER BY ordinal_position
`;
console.log('reviews table ready:');
for (const c of cols) console.log(` - ${c.column_name}: ${c.data_type}`);
