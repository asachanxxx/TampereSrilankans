import { NextResponse } from 'next/server';
import { SESSION_COOKIE, cookieOptions, destroySession } from '@/lib/session';

export const dynamic = 'force-dynamic';

/**
 * POST /api/auth/logout
 * End the session here and return the Keycloak logout address.
 */
export async function POST() {
  const logoutUrl = await destroySession();
  const response = NextResponse.json({ logoutUrl });
  response.cookies.set(SESSION_COOKIE, '', cookieOptions(0));
  return response;
}
