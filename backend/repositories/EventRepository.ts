import { Db, insertRow, likePattern, updateRow } from '../lib/db';
import { Event } from '../../event-ui/src/models/event';

const PUBLIC_ONLY = `visibility_id = 'public' AND status_id <> 'archive'`;

/**
 * EventRepository - Data access layer for events table
 * All database operations for events go through this repository
 */
export class EventRepository {
  constructor(private db: Db) {}

  /**
   * Get all public events
   */
  async listPublicEvents(): Promise<Event[]> {
    const { rows } = await this.db.query(`SELECT * FROM events WHERE ${PUBLIC_ONLY} ORDER BY event_date`);
    return rows.map(this.mapToEvent);
  }

  /**
   * Get all events (admin only)
   */
  async listAllEvents(): Promise<Event[]> {
    const { rows } = await this.db.query('SELECT * FROM events ORDER BY event_date');
    return rows.map(this.mapToEvent);
  }

  /**
   * Get event by ID
   */
  async getEventById(eventId: string): Promise<Event | null> {
    const { rows } = await this.db.query('SELECT * FROM events WHERE id = $1', [eventId]);
    return rows[0] ? this.mapToEvent(rows[0]) : null;
  }

  /**
   * Create a new event (admin only)
   */
  async createEvent(event: Partial<Event>): Promise<Event> {
    return this.mapToEvent(await insertRow(this.db, 'events', this.mapToDbRow(event)));
  }

  /**
   * Update an existing event (admin only)
   */
  async updateEvent(eventId: string, updates: Partial<Event>): Promise<Event> {
    const row = await updateRow(this.db, 'events', eventId, this.mapToDbRow(updates));
    if (!row) throw new Error('Event not found');
    return this.mapToEvent(row);
  }

  /**
   * Delete an event (admin only)
   */
  async deleteEvent(eventId: string): Promise<void> {
    await this.db.query('DELETE FROM events WHERE id = $1', [eventId]);
  }

  /**
   * Search events by title or description
   */
  async searchEvents(query: string, publicOnly: boolean = true): Promise<Event[]> {
    const { rows } = await this.db.query(
      `SELECT * FROM events WHERE (title ILIKE $1 OR description ILIKE $1)
       ${publicOnly ? `AND ${PUBLIC_ONLY}` : ''} ORDER BY event_date`,
      [likePattern(query)]
    );
    return rows.map(this.mapToEvent);
  }

  /**
   * Filter events by category
   */
  async filterByCategory(categoryId: string, publicOnly: boolean = true): Promise<Event[]> {
    const { rows } = await this.db.query(
      `SELECT * FROM events WHERE category_id = $1
       ${publicOnly ? `AND ${PUBLIC_ONLY}` : ''} ORDER BY event_date`,
      [categoryId]
    );
    return rows.map(this.mapToEvent);
  }

  /**
   * Map database row to Event model
   */
  private mapToEvent(row: any): Event {
    return {
      id: row.id,
      title: row.title,
      subtitle: row.subtitle,
      eventDate: row.event_date,
      dateTbc: row.date_tbc ?? false,
      timeTbc: row.time_tbc ?? false,
      ratingAverage: row.rating_average,
      ratingCount: row.rating_count,
      statusId: row.status_id,
      categoryId: row.category_id,
      visibilityId: row.visibility_id,
      startAt: row.start_at,
      endAt: row.end_at,
      locationName: row.location_name,
      city: row.city,
      coverImageUrl: row.cover_image_url,
      shortDescription: row.short_description,
      description: row.description,
      aboutSectionTitle: row.about_section_title,
      organizerName: row.organizer_name,
      createdAt: row.created_at,
      registrationFormId: row.registration_form_id ?? 'default',
      paymentInstructions: row.payment_instructions ?? null,
    };
  }

  /**
   * Map Event model to database row
   */
  private mapToDbRow(event: Partial<Event>): any {
    const row: any = {};
    
    if (event.title !== undefined) row.title = event.title;
    if (event.subtitle !== undefined) row.subtitle = event.subtitle;
    if (event.eventDate !== undefined) row.event_date = event.eventDate;
    if (event.dateTbc !== undefined) row.date_tbc = !!event.dateTbc;
    if (event.timeTbc !== undefined) row.time_tbc = !!event.timeTbc;
    if (event.ratingAverage !== undefined) row.rating_average = event.ratingAverage;
    if (event.ratingCount !== undefined) row.rating_count = event.ratingCount;
    if (event.statusId !== undefined) row.status_id = event.statusId;
    if (event.categoryId !== undefined) row.category_id = event.categoryId;
    if (event.visibilityId !== undefined) row.visibility_id = event.visibilityId;
    if (event.startAt !== undefined) row.start_at = event.startAt;
    if (event.endAt !== undefined) row.end_at = event.endAt;
    if (event.locationName !== undefined) row.location_name = event.locationName;
    if (event.city !== undefined) row.city = event.city;
    if (event.coverImageUrl !== undefined) row.cover_image_url = event.coverImageUrl;
    if (event.shortDescription !== undefined) row.short_description = event.shortDescription;
    if (event.description !== undefined) row.description = event.description;
    if (event.aboutSectionTitle !== undefined) row.about_section_title = event.aboutSectionTitle;
    if (event.organizerName !== undefined) row.organizer_name = event.organizerName;
    if (event.registrationFormId !== undefined) row.registration_form_id = event.registrationFormId;
    if (event.paymentInstructions !== undefined) {
      row.payment_instructions =
        event.paymentInstructions === null ? null : JSON.stringify(event.paymentInstructions);
    }

    return row;
  }
}
