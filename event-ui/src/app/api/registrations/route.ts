import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@backend/lib/db';
import { RegistrationService } from '@backend/services/RegistrationService';
import { EventRepository } from '@backend/repositories/EventRepository';
import { RegistrationValidator } from '@backend/validators/RegistrationValidator';
import { sendTicketEmail } from '../../../lib/emailService';

export const dynamic = 'force-dynamic';

/**
 * POST /api/registrations
 * Register a visitor for an event. No login needed.
 */
export async function POST(request: NextRequest) {
  try {
    const db = getDb();
    const registrationService = new RegistrationService(db);

    const body = await request.json();
    const {
      eventId,
      fullName,
      whatsappNumber,
      email,
      spouseName,
      childrenUnder7Count,
      childrenOver7Count,
      childrenNamesAndAges,
      children,
      vegetarianMealCount,
      nonVegetarianMealCount,
      kidsMealCount,
      otherPreferences,
      consentToStorePersonalData,
      extraAnswers,
    } = body;

    if (!eventId) {
      return NextResponse.json({ error: 'Event ID is required' }, { status: 400 });
    }

    // Answers of a form design that have no column of their own (optional)
    try {
      RegistrationValidator.validateExtraAnswers(extraAnswers);
    } catch (err: any) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }

    const formData = {
      fullName,
      whatsappNumber,
      email,
      spouseName,
      childrenUnder7Count,
      childrenOver7Count,
      childrenNamesAndAges,
      children: children ?? [],
      vegetarianMealCount,
      nonVegetarianMealCount,
      kidsMealCount,
      otherPreferences,
      consentToStorePersonalData,
      extraAnswers: extraAnswers ?? undefined,
    };

    const { registration, ticket } = await registrationService.registerGuest(eventId, formData);

    // Send ticket email fire-and-forget (failure must not break the response)
    new EventRepository(db)
      .getEventById(eventId)
      .then((event) => sendTicketEmail(email, fullName, event?.title ?? 'the event', ticket.ticketNumber))
      .catch((err) => console.error(`[email] Failed to send ticket email (ticket: ${ticket.ticketNumber}):`, err));

    return NextResponse.json(
      {
        registration,
        ticketNumber: ticket.ticketNumber,
        message: 'Successfully registered.',
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('POST /api/registrations error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to register for event' },
      {
        status: error.message?.includes('Authentication') ? 401
          : error.message?.includes('already registered') ? 409
          : error.message?.includes('not found') ? 404
          : error.message?.includes('permission') ? 403
          : error.message?.includes('not open') ? 400
          : 500,
      }
    );
  }
}

