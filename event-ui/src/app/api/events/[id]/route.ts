import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@backend/lib/db';
import { EventService } from '@backend/services/EventService';
import { getCurrentUser } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

/**
 * GET /api/events/[id]
 * Get event details by ID
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDb();
    const eventService = new EventService(db);
    const user = await getCurrentUser();

    const eventId = params.id;

    const event = await eventService.getEventById(eventId, user);

    if (!event) {
      return NextResponse.json(
        { error: 'Event not found or access denied' },
        { status: 404 }
      );
    }

    return NextResponse.json({ event }, { status: 200 });
  } catch (error: any) {
    console.error(`GET /api/events/${params.id} error:`, error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch event' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/events/[id]
 * Update event (admin only)
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDb();
    const eventService = new EventService(db);
    const user = await getCurrentUser();

    const eventId = params.id;
    const body = await request.json();

    const event = await eventService.updateEvent(eventId, body, user);

    return NextResponse.json({ event }, { status: 200 });
  } catch (error: any) {
    console.error(`PUT /api/events/${params.id} error:`, error);
    return NextResponse.json(
      { error: error.message || 'Failed to update event' },
      { 
        status: error.message?.includes('admin') ? 403 
          : error.message?.includes('not found') ? 404 
          : (error.name === 'ValidationError' || error.message?.includes('Validation')) ? 400 
          : 500 
      }
    );
  }
}

/**
 * DELETE /api/events/[id]
 * Delete event (admin only)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDb();
    const eventService = new EventService(db);
    const user = await getCurrentUser();

    const eventId = params.id;

    await eventService.deleteEvent(eventId, user);

    return NextResponse.json({ message: 'Event deleted successfully' }, { status: 200 });
  } catch (error: any) {
    console.error(`DELETE /api/events/${params.id} error:`, error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete event' },
      { 
        status: error.message?.includes('admin') ? 403 
          : error.message?.includes('not found') ? 404 
          : 500 
      }
    );
  }
}
