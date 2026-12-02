import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@backend/lib/db';
import { AdminService } from '@backend/services/AdminService';
import { requireAdmin } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/stats
 * Platform-wide statistics (admin only)
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAdmin();
    const db = getDb();
    const adminService = new AdminService(db);

    const stats = await adminService.getPlatformStatistics(user);
    return NextResponse.json(stats, { status: 200 });
  } catch (error: any) {
    console.error('GET /api/admin/stats error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch stats' },
      { status: error.message?.includes('Admin') ? 403 : 500 }
    );
  }
}
