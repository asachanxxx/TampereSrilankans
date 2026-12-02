import type { Db } from '../lib/db';

export class ConfigRepository {
  constructor(private db: Db) {}

  /**
   * Get a single config value by key. Returns null if not found.
   */
  async getConfig(key: string): Promise<string | null> {
    const { rows } = await this.db.query('SELECT value FROM app_config WHERE key = $1', [key]);
    return rows[0]?.value ?? null;
  }

  /**
   * Get all config values as a plain key→value record.
   */
  async getAllConfig(): Promise<Record<string, string>> {
    const { rows } = await this.db.query('SELECT key, value FROM app_config');
    return Object.fromEntries(rows.map((row) => [row.key, row.value]));
  }
}
