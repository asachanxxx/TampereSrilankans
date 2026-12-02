/**
 * Staff login: Keycloak (OpenID Connect) plus server-side sessions in PostgreSQL.
 * The browser only holds a random session id; tokens never leave the server.
 */

import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';
import { cookies } from 'next/headers';
import * as client from 'openid-client';
import { getDb } from '@backend/lib/db';
import { ProfileRepository } from '@backend/repositories/ProfileRepository';
import type { AppUser, UserRole } from '@/models/user';

export const SESSION_COOKIE = 'staff_session';
export const LOGIN_COOKIE = 'staff_login';

const SESSION_HOURS = 12;
/** How often roles are re-read from Keycloak. */
const RECHECK_MS = 5 * 60 * 1000;
/** How long a session survives if Keycloak cannot be reached. */
const OUTAGE_GRACE_MS = 30 * 60 * 1000;

const ROLE_ORDER: UserRole[] = ['admin', 'moderator', 'organizer'];

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

export function appUrl(path = ''): string {
  return requireEnv('APP_URL').replace(/\/$/, '') + path;
}

/** Options for a server-only cookie. */
export function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: appUrl().startsWith('https://'),
    path: '/',
    maxAge,
  };
}

// ── Keycloak ────────────────────────────────────────────────────────────────

let configPromise: Promise<client.Configuration> | null = null;

export function oidcConfig(): Promise<client.Configuration> {
  if (!configPromise) {
    const issuer = new URL(requireEnv('KEYCLOAK_ISSUER'));
    configPromise = client.discovery(
      issuer,
      requireEnv('KEYCLOAK_CLIENT_ID'),
      requireEnv('KEYCLOAK_CLIENT_SECRET'),
      undefined,
      // Plain http is only for local development.
      issuer.protocol === 'http:' && process.env.NODE_ENV !== 'production'
        ? { execute: [client.allowInsecureRequests] }
        : undefined
    );
    configPromise.catch(() => {
      configPromise = null; // try again on the next request
    });
  }
  return configPromise;
}

type Claims = Record<string, unknown> | undefined;

function roleFromClaims(claims: Claims): UserRole | null {
  const roles = Array.isArray(claims?.roles) ? claims.roles : [];
  return ROLE_ORDER.find((r) => roles.includes(r)) ?? null;
}

async function saveProfile(claims: NonNullable<Claims>, role: UserRole): Promise<AppUser> {
  const email = typeof claims.email === 'string' ? claims.email : null;
  const name = [claims.name, claims.preferred_username, email].find(
    (v): v is string => typeof v === 'string' && v.trim().length > 0
  );
  return new ProfileRepository(getDb()).upsertProfile(String(claims.sub), name ?? 'Staff', email, role);
}

// ── Encryption of stored tokens ─────────────────────────────────────────────

function encryptionKey(): Buffer {
  const secret = requireEnv('SESSION_SECRET');
  if (secret.length < 32) throw new Error('SESSION_SECRET must be at least 32 characters');
  return createHash('sha256').update(secret).digest();
}

function encrypt(text: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const data = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64');
}

function decrypt(stored: string): string {
  const raw = Buffer.from(stored, 'base64');
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), raw.subarray(0, 12));
  decipher.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8');
}

const hashId = (id: string) => createHash('sha256').update(id).digest('hex');

// ── Sessions ────────────────────────────────────────────────────────────────

type Tokens = {
  refresh_token?: string;
  id_token?: string;
  claims(): unknown;
};

/** Create a session after login. Returns null if the person has no staff role. */
export async function createSession(tokens: Tokens): Promise<string | null> {
  const claims = tokens.claims() as Claims;
  const role = roleFromClaims(claims);
  if (!claims || !role || !tokens.refresh_token || !tokens.id_token) return null;

  const user = await saveProfile(claims, role);
  const id = randomBytes(32).toString('base64url');
  const db = getDb();
  await db.query('DELETE FROM staff_sessions WHERE expires_at < now()');
  await db.query(
    `INSERT INTO staff_sessions (id, user_id, refresh_token, id_token, expires_at)
     VALUES ($1, $2, $3, $4, now() + make_interval(hours => $5))`,
    [hashId(id), user.id, encrypt(tokens.refresh_token), encrypt(tokens.id_token), SESSION_HOURS]
  );
  return id;
}

export const SESSION_MAX_AGE = SESSION_HOURS * 3600;

/** The signed-in staff member, or null. */
export async function getSessionUser(): Promise<AppUser | null> {
  const cookie = cookies().get(SESSION_COOKIE)?.value;
  if (!cookie) return null;

  const db = getDb();
  const profiles = new ProfileRepository(db);
  const id = hashId(cookie);
  const { rows } = await db.query(
    'SELECT * FROM staff_sessions WHERE id = $1 AND expires_at > now()',
    [id]
  );
  const session = rows[0];
  if (!session) return null;

  const age = Date.now() - new Date(session.checked_at).getTime();
  if (age < RECHECK_MS) {
    const user = await profiles.getProfileById(session.user_id);
    return user && ROLE_ORDER.includes(user.role) ? user : null;
  }

  // Ask Keycloak again: the account may be disabled or the role changed.
  try {
    const tokens = await client.refreshTokenGrant(await oidcConfig(), decrypt(session.refresh_token));
    const claims = tokens.claims() as Claims;
    const role = roleFromClaims(claims);
    if (!claims || claims.sub !== session.user_id || !role) {
      await profiles.setRole(session.user_id, 'user');
      await db.query('DELETE FROM staff_sessions WHERE user_id = $1', [session.user_id]);
      return null;
    }
    const user = await saveProfile(claims, role);
    await db.query(
      'UPDATE staff_sessions SET refresh_token = $2, id_token = $3, checked_at = now() WHERE id = $1',
      [
        id,
        encrypt(tokens.refresh_token ?? decrypt(session.refresh_token)),
        encrypt(tokens.id_token ?? decrypt(session.id_token)),
      ]
    );
    return user;
  } catch (error) {
    if (error instanceof client.ResponseBodyError && error.error === 'invalid_grant') {
      await db.query('DELETE FROM staff_sessions WHERE id = $1', [id]);
      return null;
    }
    console.error('[auth] could not re-check session with Keycloak:', (error as Error).message);
    return age < OUTAGE_GRACE_MS ? profiles.getProfileById(session.user_id) : null;
  }
}

/** End the session. Returns the Keycloak logout address, if there was one. */
export async function destroySession(): Promise<string | null> {
  const cookie = cookies().get(SESSION_COOKIE)?.value;
  if (!cookie) return null;
  const { rows } = await getDb().query(
    'DELETE FROM staff_sessions WHERE id = $1 RETURNING id_token',
    [hashId(cookie)]
  );
  if (!rows[0]) return null;
  try {
    return client.buildEndSessionUrl(await oidcConfig(), {
      id_token_hint: decrypt(rows[0].id_token),
      post_logout_redirect_uri: appUrl('/'),
    }).href;
  } catch (error) {
    console.error('[auth] could not build Keycloak logout address:', (error as Error).message);
    return null;
  }
}
