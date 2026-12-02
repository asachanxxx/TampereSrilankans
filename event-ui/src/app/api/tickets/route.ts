import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@backend/lib/db';
import { TicketService } from '@backend/services/TicketService';
import { EventRepository } from '@backend/repositories/EventRepository';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/**
 * GET /api/tickets?ticketNumber=XXXX
 * Public ticket lookup by number.
 * Visitors get only what the ticket page shows; staff also get contact and lifecycle details.
 */
export async function GET(request: NextRequest) {
  try {
    const ticketNumber = new URL(request.url).searchParams.get('ticketNumber');
    if (!ticketNumber) {
      return NextResponse.json({ error: 'ticketNumber is required' }, { status: 400 });
    }

    const db = getDb();
    const ticket = await new TicketService(db).getTicketByNumber(ticketNumber);
    if (!ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    const found = await new EventRepository(db).getEventById(ticket.eventId);
    const event = found && {
      title: found.title,
      event_date: found.eventDate,
      location_name: found.locationName ?? null,
      city: found.city ?? null,
    };

    const currentUser = await getCurrentUser();
    if (!currentUser) {
      const { ticketNumber: number, eventId, issuedToName } = ticket;
      return NextResponse.json({
        ticket: { ticketNumber: number, eventId, issuedToName },
        event,
        registration: null,
      });
    }

    const { rows } = await db.query(
      `SELECT whatsapp_number, spouse_name, children_under_7_count, children_over_7_count
       FROM event_registrations
       WHERE event_id = $1 AND (user_id = $2 OR lower(email) = lower($3))
       ORDER BY (user_id = $2) DESC NULLS LAST LIMIT 1`,
      [ticket.eventId, ticket.userId, ticket.issuedToEmail]
    );
    const reg = rows[0];
    return NextResponse.json({
      ticket,
      event,
      registration: reg
        ? {
            whatsappNumber: reg.whatsapp_number ?? null,
            spouseName: reg.spouse_name ?? null,
            childrenUnder7Count: reg.children_under_7_count ?? 0,
            childrenOver7Count: reg.children_over_7_count ?? 0,
          }
        : null,
    });
  } catch (error: any) {
    console.error('GET /api/tickets error:', error);
    return NextResponse.json({ error: 'Failed to fetch ticket' }, { status: 500 });
  }
}
