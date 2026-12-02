import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@backend/lib/db';
import { AdminService } from '@backend/services/AdminService';
import { requireAdmin } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/users
 * List staff who have signed in (admin only).
 * Accounts and roles are managed in Keycloak, not here.
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAdmin();
    const db = getDb();
    const adminService = new AdminService(db);

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (userId) {
      // Get specific user
      const targetUser = await adminService.getUserById(userId, user);
      if (!targetUser) {
        return NextResponse.json(
          { error: 'User not found' },
          { status: 404 }
        );
      }
      return NextResponse.json({ user: targetUser }, { status: 200 });
    } else {
      // Get all users
      const users = await adminService.getAllUsers(user);
      return NextResponse.json({ users }, { status: 200 });
    }
  } catch (error: any) {
    console.error('GET /api/admin/users error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch users' },
      { status: error.message?.includes('Admin') ? 403 : 500 }
    );
  }
}

