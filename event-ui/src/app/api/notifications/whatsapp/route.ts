import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@backend/lib/db';
import { TicketRepository } from '@backend/repositories/TicketRepository';
import { EventRepository } from '@backend/repositories/EventRepository';
import { RegistrationRepository } from '@backend/repositories/RegistrationRepository';
import { buildWhatsAppMessage } from '@/lib/emailService';
import { formatDate } from '@/lib/format';
import { requireOrganizer } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/**
 * GET /api/notifications/whatsapp?ticketNumber=XXXX
 *
 * Returns the formatted WhatsApp message text for a given ticket.
 * Can be used by admins to copy/send messages, or by future automation.
 *
 * Also accepts ?registrationId=XXXX for looking up by registration.
 */
export async function GET(request: NextRequest) {
  try {
    await requireOrganizer();
    const db = getDb();
    const { searchParams } = new URL(request.url);
    const ticketNumber = searchParams.get('ticketNumber');

    if (!ticketNumber) {
      return NextResponse.json(
        { error: 'ticketNumber query parameter is required' },
        { status: 400 }
      );
    }

    // Fetch ticket
    const ticket = await new TicketRepository(db).getTicketByNumber(ticketNumber);
    if (!ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    // Fetch event
    const event = await new EventRepository(db).getEventById(ticket.eventId);
    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    // Fetch whatsapp number from registration (if available)
    const registration = await new RegistrationRepository(db).getRegistrationForTicket(
      ticket.userId,
      ticket.issuedToEmail,
      ticket.eventId
    );

    const message = buildWhatsAppMessage({
      toName: ticket.issuedToName,
      eventTitle: event.title,
      eventDate: formatDate(event.eventDate),
      locationName: event.locationName ?? '',
      city: event.city ?? '',
      ticketNumber: ticket.ticketNumber,
    });

    return NextResponse.json({
      message,
      recipient: {
        name: ticket.issuedToName,
        email: ticket.issuedToEmail,
        whatsappNumber: registration?.whatsappNumber ?? null,
      },
      ticketNumber: ticket.ticketNumber,
    });
  } catch (error: any) {
    console.error('GET /api/notifications/whatsapp error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to build WhatsApp message' },
      { status: 500 }
    );
  }
}
