import { NextResponse } from 'next/server';
import * as client from 'openid-client';
import { LOGIN_COOKIE, appUrl, cookieOptions, oidcConfig } from '@/lib/session';

export const dynamic = 'force-dynamic';

/**
 * GET /api/auth/login
 * Send the staff member to Keycloak.
 */
export async function GET() {
  try {
    const config = await oidcConfig();
    const verifier = client.randomPKCECodeVerifier();
    const state = client.randomState();
    const nonce = client.randomNonce();

    const url = client.buildAuthorizationUrl(config, {
      redirect_uri: appUrl('/api/auth/callback'),
      scope: 'openid profile email',
      code_challenge: await client.calculatePKCECodeChallenge(verifier),
      code_challenge_method: 'S256',
      state,
      nonce,
    });

    const response = NextResponse.redirect(url.href);
    response.cookies.set(LOGIN_COOKIE, JSON.stringify({ verifier, state, nonce }), cookieOptions(600));
    return response;
  } catch (error) {
    console.error('[auth] login failed to start:', error);
    return NextResponse.redirect(appUrl('/auth?error=unavailable'));
  }
}
