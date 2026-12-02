import type { Db } from '../lib/db';
import { AppUser, UserRole } from '../../event-ui/src/models/user';

/**
 * ProfileRepository - staff who have signed in through Keycloak.
 * Names, emails and roles are copied from Keycloak and must not be edited here.
 */
export class ProfileRepository {
  constructor(private db: Db) {}

  async getProfileById(userId: string): Promise<AppUser | null> {
    const { rows } = await this.db.query('SELECT * FROM profiles WHERE id = $1', [userId]);
    return rows[0] ? this.mapToAppUser(rows[0]) : null;
  }

  /**
   * Create or refresh a profile from Keycloak data.
   */
  async upsertProfile(
    userId: string,
    displayName: string,
    email: string | null,
    role: UserRole
  ): Promise<AppUser> {
    const { rows } = await this.db.query(
      `INSERT INTO profiles (id, display_name, email, role) VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO UPDATE SET display_name = $2, email = $3, role = $4
       RETURNING *`,
      [userId, displayName, email, role]
    );
    return this.mapToAppUser(rows[0]);
  }

  async setRole(userId: string, role: UserRole): Promise<void> {
    await this.db.query('UPDATE profiles SET role = $2 WHERE id = $1', [userId, role]);
  }

  async getAllProfiles(): Promise<AppUser[]> {
    const { rows } = await this.db.query('SELECT * FROM profiles ORDER BY created_at DESC');
    return rows.map((row) => this.mapToAppUser(row));
  }

  /**
   * Get all staff profiles (organizer, moderator, admin).
   * Used to populate assignment dropdowns.
   */
  async getStaffProfiles(): Promise<AppUser[]> {
    const { rows } = await this.db.query(
      `SELECT * FROM profiles WHERE role IN ('organizer','moderator','admin') ORDER BY role, display_name`
    );
    return rows.map((row) => this.mapToAppUser(row));
  }

  private mapToAppUser(row: any): AppUser {
    return {
      id: row.id,
      name: row.display_name,
      displayName: row.display_name,
      email: row.email || 'unknown@example.com',
      role: row.role,
      createdAt: row.created_at,
    };
  }
}
