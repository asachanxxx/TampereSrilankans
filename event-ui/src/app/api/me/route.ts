import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/**
 * GET /api/me
 * Returns the signed-in staff member, or null.
 */
export async function GET() {
  try {
    return NextResponse.json({ user: await getCurrentUser() });
  } catch (error) {
    console.error('GET /api/me error:', error);
    return NextResponse.json({ user: null });
  }
}
