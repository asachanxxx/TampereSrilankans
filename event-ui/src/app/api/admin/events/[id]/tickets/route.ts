import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@backend/lib/db';
import { TicketRepository } from '@backend/repositories/TicketRepository';
import { requireOrganizer } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/events/[id]/tickets
 * Return all tickets for a specific event.
 * Requires organizer / moderator / admin role.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requireOrganizer();

    // Use admin client to bypass RLS (staff reading all tickets)
    const db = getDb();
    const repo = new TicketRepository(db);

    const tickets = await repo.getEventTickets(params.id);

    // Enrich with whatsapp numbers and registration details from event_registrations
    const { rows: regs } = await db.query(
      `SELECT user_id, email, whatsapp_number, spouse_name, children_over_7_count
       FROM event_registrations WHERE event_id = $1`,
      [params.id]
    );

    type RegRecord = { user_id: string | null; email: string; whatsapp_number: string | null; spouse_name: string | null; children_over_7_count: number | null };
    const regByUserId = new Map<string, RegRecord>();
    const regByEmail = new Map<string, RegRecord>();
    regs.forEach((r: RegRecord) => {
      if (r.user_id) regByUserId.set(r.user_id, r);
      if (r.email) regByEmail.set(r.email.toLowerCase(), r);
    });

    const enriched = tickets.map((t) => {
      const reg =
        (t.userId ? regByUserId.get(t.userId) : undefined) ??
        regByEmail.get(t.issuedToEmail.toLowerCase());
      return {
        ...t,
        whatsappNumber: reg?.whatsapp_number ?? null,
        spouseName: reg?.spouse_name ?? null,
        childrenOver7Count: reg?.children_over_7_count ?? 0,
      };
    });

    return NextResponse.json({ tickets: enriched }, { status: 200 });
  } catch (error: any) {
    console.error('GET /api/admin/events/[id]/tickets error:', error);
    const status =
      error.message?.includes('Authentication') ? 401 :
      error.message?.includes('access required') ? 403 :
      500;
    return NextResponse.json({ error: error.message || 'Failed to fetch tickets' }, { status });
  }
}
