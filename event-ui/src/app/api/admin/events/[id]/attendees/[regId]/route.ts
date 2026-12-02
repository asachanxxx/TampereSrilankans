import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@backend/lib/db';
import { RegistrationRepository } from '@backend/repositories/RegistrationRepository';
import { TicketRepository } from '@backend/repositories/TicketRepository';
import { ChildrenRepository } from '@backend/repositories/ChildrenRepository';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/**
 * PATCH /api/admin/events/[id]/attendees/[regId]
 * Admin-only: directly update any field on a registration.
 * Used by the AttendeeEditDialog in the event-management workspace.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string; regId: string } }
) {
  try {
    await requireAdmin();

    const body = await request.json();
    const {
      fullName,
      email,
      whatsappNumber,
      spouseName,
      childrenUnder7Count,
      childrenOver7Count,
      childrenNamesAndAges,
      children,
      vegetarianMealCount,
      nonVegetarianMealCount,
      kidsMealCount,
      otherPreferences,
    } = body;

    // Build update fields – only include keys that were provided (camelCase to match RegistrationRepository)
    const fields: Record<string, any> = {};
    if (fullName !== undefined) fields.fullName = fullName;
    if (email !== undefined) fields.email = email;
    if (whatsappNumber !== undefined) fields.whatsappNumber = whatsappNumber;
    if (spouseName !== undefined) fields.spouseName = spouseName;
    if (childrenUnder7Count !== undefined) fields.childrenUnder7Count = childrenUnder7Count;
    if (childrenOver7Count !== undefined) fields.childrenOver7Count = childrenOver7Count;
    if (childrenNamesAndAges !== undefined) fields.childrenNamesAndAges = childrenNamesAndAges;
    if (vegetarianMealCount !== undefined) fields.vegetarianMealCount = vegetarianMealCount;
    if (nonVegetarianMealCount !== undefined) fields.nonVegetarianMealCount = nonVegetarianMealCount;
    if (kidsMealCount !== undefined) fields.kidsMealCount = kidsMealCount;
    if (otherPreferences !== undefined) fields.otherPreferences = otherPreferences;

    if (Object.keys(fields).length === 0 && children === undefined) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
    }

    const db = getDb();
    const repo = new RegistrationRepository(db);

    let registration = null;
    if (Object.keys(fields).length > 0) {
      registration = await repo.updateRegistration(params.regId, fields);
    } else {
      registration = await repo.getRegistrationById(params.regId);
    }

    // Update structured children if provided
    if (children !== undefined && Array.isArray(children)) {
      // Find the ticket via (user_id, event_id) or (email, event_id) for guests
      const reg = registration ?? await repo.getRegistrationById(params.regId);
      if (reg) {
        const ticket = await new TicketRepository(db).getTicketForRegistration(reg);
        if (ticket) {
          const childrenRepo = new ChildrenRepository(db);
          await childrenRepo.replaceChildren(ticket.id, children);
        }
      }
    }

    return NextResponse.json({ registration }, { status: 200 });
  } catch (error: any) {
    console.error(`PATCH /api/admin/events/${params?.id}/attendees/${params?.regId} error:`, error);
    const status =
      error.message?.includes('Authentication') ? 401 :
      error.message?.includes('Admin access') ? 403 :
      error.message?.includes('not found') ? 404 : 500;
    return NextResponse.json({ error: error.message || 'Failed to update registration' }, { status });
  }
}
