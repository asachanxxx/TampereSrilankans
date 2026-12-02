import { NextRequest, NextResponse } from 'next/server';
import * as client from 'openid-client';
import {
  LOGIN_COOKIE,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  appUrl,
  cookieOptions,
  createSession,
  oidcConfig,
} from '@/lib/session';

export const dynamic = 'force-dynamic';

/**
 * GET /api/auth/callback
 * Keycloak sends the staff member back here after sign-in.
 */
export async function GET(request: NextRequest) {
  const finish = (path: string) => {
    const response = NextResponse.redirect(appUrl(path));
    response.cookies.set(LOGIN_COOKIE, '', cookieOptions(0));
    return response;
  };

  try {
    const saved = request.cookies.get(LOGIN_COOKIE)?.value;
    if (!saved) return finish('/auth?error=expired');
    const { verifier, state, nonce } = JSON.parse(saved);

    const tokens = await client.authorizationCodeGrant(
      await oidcConfig(),
      // Built from APP_URL: behind a proxy request.url is the internal address.
      new URL(appUrl('/api/auth/callback') + request.nextUrl.search),
      {
        pkceCodeVerifier: verifier,
        expectedState: state,
        expectedNonce: nonce,
        idTokenExpected: true,
      }
    );

    const sessionId = await createSession(tokens);
    if (!sessionId) return finish('/not-authorized');

    const response = finish('/auth');
    response.cookies.set(SESSION_COOKIE, sessionId, cookieOptions(SESSION_MAX_AGE));
    return response;
  } catch (error) {
    console.error('[auth] callback failed:', error);
    return finish('/auth?error=failed');
  }
}
