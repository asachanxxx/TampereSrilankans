import type { Db } from '../lib/db';
import { AppUser, UserRole } from '../../event-ui/src/models/user';
import { Event } from '../../event-ui/src/models/event';
import { PermissionsRepository } from '../repositories/PermissionsRepository';

// =====================================================
// DB-driven permission cache (5 min TTL)
// =====================================================

/** role → Set<permissionId> */
let _permCache: Map<string, Set<string>> | null = null;
let _cacheLoadedAt = 0;
const CACHE_TTL_MS = 5 * 60 * 1000;

/**
 * Load permissions from DB into the module-level cache.
 * Automatically called by hasPermission() when the cache is stale.
 */
async function loadPermissionCache(db: Db): Promise<void> {
  const repo = new PermissionsRepository(db);
  const map = await repo.getAllRolePermissions();
  _permCache = new Map(Object.entries(map).map(([role, perms]) => [role, new Set(perms)]));
  _cacheLoadedAt = Date.now();
}

/**
 * Check whether a role holds a specific permission.
 * Uses an in-memory cache (5-min TTL) so DB calls are infrequent.
 */
export async function hasPermission(
  db: Db,
  role: UserRole | null | undefined,
  permission: string
): Promise<boolean> {
  if (!role) return false;
  if (!_permCache || Date.now() - _cacheLoadedAt > CACHE_TTL_MS) {
    await loadPermissionCache(db);
  }
  return _permCache?.get(role)?.has(permission) ?? false;
}

/**
 * Invalidate the permission cache – call this after any grant/revoke operation.
 */
export function invalidatePermissionCache(): void {
  _permCache = null;
  _cacheLoadedAt = 0;
}

/**
 * Access control policies - Business logic for authorization
 * Used in the service layer
 */

/**
 * Check if user is an admin
 */
export function isAdmin(user: AppUser | null): boolean {
  return user?.role === 'admin';
}

/**
 * Check if user is a moderator (or higher)
 */
export function isModerator(user: AppUser | null): boolean {
  return user?.role === 'moderator' || user?.role === 'admin';
}

/**
 * Check if user is an organizer (or higher)
 */
export function isOrganizer(user: AppUser | null): boolean {
  return user?.role === 'organizer' || user?.role === 'moderator' || user?.role === 'admin';
}

/**
 * Check if user is a verified member (or higher)
 */
export function isMember(user: AppUser | null): boolean {
  return user?.role === 'member' || user?.role === 'organizer' || user?.role === 'moderator' || user?.role === 'admin';
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated(user: AppUser | null): boolean {
  return user !== null;
}

/**
 * Check if user can edit an event
 * Only admins can edit events
 */
export function canEditEvent(user: AppUser | null, event?: Event): boolean {
  return isAdmin(user);
}

/**
 * Check if user can delete an event
 * Only admins can delete events
 */
export function canDeleteEvent(user: AppUser | null, event?: Event): boolean {
  return isAdmin(user);
}

/**
 * Check if user can create an event
 * Only admins can create events
 */
export function canCreateEvent(user: AppUser | null): boolean {
  return isAdmin(user);
}

/**
 * Check if user can view an event.
 * Public events are visible to everyone, anything else only to admins.
 */
export function canViewEvent(user: AppUser | null, event: Event): boolean {
  return event.visibilityId === 'public' || isAdmin(user);
}

/**
 * Check if user can view event registrations
 * Only admins can view event registrations
 */
export function canViewEventRegistrations(user: AppUser | null): boolean {
  return isAdmin(user);
}

/**
 * Check if user can manage ticket lifecycle
 * (assign, send payment details, confirm payment).
 * Organizers, moderators, and admins can manage tickets.
 */
export function canManageTickets(user: AppUser | null): boolean {
  return isOrganizer(user);
}

/**
 * Check if user can board tickets (check-in attendees at event entrance).
 * Organizers, moderators, and admins can board tickets.
 */
export function canBoardTickets(user: AppUser | null): boolean {
  return isOrganizer(user);
}

/**
 * Check if user can manage user roles
 * Only admins can manage roles
 */
export function canManageRoles(user: AppUser | null): boolean {
  return isAdmin(user);
}

/**
 * Authorization error
 */
export class AuthorizationError extends Error {
  constructor(message: string = 'Unauthorized') {
    super(message);
    this.name = 'AuthorizationError';
  }
}

/**
 * Require admin role, throw error if not admin
 */
export function requireAdmin(user: AppUser | null): void {
  if (!isAdmin(user)) {
    throw new AuthorizationError('Admin access required');
  }
}

/**
 * Require organizer role (or higher), throw error if not met.
 * Organizer, moderator, and admin all pass this check.
 */
export function requireOrganizer(user: AppUser | null): void {
  if (!isOrganizer(user)) {
    throw new AuthorizationError('Organizer access required');
  }
}

/**
 * Require authenticated user, throw error if not authenticated
 */
export function requireAuth(user: AppUser | null): void {
  if (!isAuthenticated(user)) {
    throw new AuthorizationError('Authentication required');
  }
}
