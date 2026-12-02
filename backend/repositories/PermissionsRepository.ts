import type { Db } from '../lib/db';

export interface Permission {
  id: string;
  category: string;
  description: string;
}

/**
 * PermissionsRepository - Data access layer for permissions and role_permissions tables
 */
export class PermissionsRepository {
  constructor(private db: Db) {}

  /**
   * Get all defined permissions
   */
  async getAllPermissions(): Promise<Permission[]> {
    const { rows } = await this.db.query(
      'SELECT id, category, description FROM permissions ORDER BY category, id'
    );
    return rows;
  }

  /**
   * Get the permission IDs granted to a single role
   */
  async getRolePermissions(role: string): Promise<string[]> {
    const { rows } = await this.db.query(
      'SELECT permission_id FROM role_permissions WHERE role = $1',
      [role]
    );
    return rows.map((row) => row.permission_id);
  }

  /**
   * Get the full permission map for all roles – used to populate the in-memory cache
   * Returns: { role: [permissionId, ...] }
   */
  async getAllRolePermissions(): Promise<Record<string, string[]>> {
    const { rows } = await this.db.query('SELECT role, permission_id FROM role_permissions');
    const map: Record<string, string[]> = {};
    for (const row of rows) (map[row.role] ??= []).push(row.permission_id);
    return map;
  }

  /**
   * Grant a permission to a role.  No-ops if already granted.
   */
  async grantPermission(role: string, permissionId: string): Promise<void> {
    await this.db.query(
      'INSERT INTO role_permissions (role, permission_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [role, permissionId]
    );
  }

  /**
   * Revoke a permission from a role.
   */
  async revokePermission(role: string, permissionId: string): Promise<void> {
    await this.db.query(
      'DELETE FROM role_permissions WHERE role = $1 AND permission_id = $2',
      [role, permissionId]
    );
  }
}
