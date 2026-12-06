import { Pool, type QueryResultRow } from "pg";
import "dotenv/config";

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Many rows
export async function queryMany<T extends QueryResultRow>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  const result = await pool.query<T>(sql, params);
  return result.rows;
}

// One row, or null if nothing came back
export async function queryOne<T extends QueryResultRow>(
  sql: string,
  params: unknown[] = []
): Promise<T | null> {
  const result = await pool.query<T>(sql, params);
  return result.rows[0] ?? null;
}

// No result needed (procedures, void functions)
export async function execute(sql: string, params: unknown[] = []): Promise<void> {
  await pool.query(sql, params);
}