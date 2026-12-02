import { Pool, types } from 'pg';

// Keep the same value shapes the app already expects.
types.setTypeParser(1082, (v) => v);                           // date -> 'YYYY-MM-DD'
types.setTypeParser(1184, (v) => new Date(v).toISOString());   // timestamptz -> ISO string
types.setTypeParser(1700, (v) => parseFloat(v));               // numeric -> number

export interface Db {
  query(text: string, params?: unknown[]): Promise<{ rows: any[]; rowCount: number | null }>;
}

// Survive hot reload in development without opening a new pool each time.
const globalForDb = globalThis as unknown as { __appPool?: Pool };

/** Shared connection pool. Server-side only. */
export function getDb(): Db {
  if (!globalForDb.__appPool) {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
    const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
    pool.on('error', (err) => console.error('[db] idle connection error:', err.message));
    globalForDb.__appPool = pool;
  }
  return globalForDb.__appPool;
}

// Table and column names below always come from code, never from user input.

export async function insertRow(db: Db, table: string, row: Record<string, unknown>): Promise<any> {
  const cols = Object.keys(row);
  const marks = cols.map((_, i) => `$${i + 1}`);
  const { rows } = await db.query(
    `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${marks.join(', ')}) RETURNING *`,
    Object.values(row)
  );
  return rows[0];
}

/** Update one row by id. Returns the updated row, or null if it does not exist. */
export async function updateRow(
  db: Db,
  table: string,
  id: string,
  changes: Record<string, unknown>
): Promise<any | null> {
  const cols = Object.keys(changes);
  if (cols.length === 0) {
    return (await db.query(`SELECT * FROM ${table} WHERE id = $1`, [id])).rows[0] ?? null;
  }
  const sets = cols.map((c, i) => `${c} = $${i + 2}`);
  const { rows } = await db.query(
    `UPDATE ${table} SET ${sets.join(', ')} WHERE id = $1 RETURNING *`,
    [id, ...Object.values(changes)]
  );
  return rows[0] ?? null;
}

/** Build a "contains" pattern for ILIKE with wildcards in the input escaped. */
export function likePattern(input: string): string {
  return `%${input.replace(/[\\%_]/g, '\\$&')}%`;
}
