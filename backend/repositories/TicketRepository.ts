import { Db, insertRow, likePattern, updateRow } from '../lib/db';
import { Ticket } from '../../event-ui/src/models/ticket';
import { randomUUID } from 'crypto';

export type SearchTicketResult = {
  ticket: Ticket;
  eventTitle: string | null;
};

/**
 * TicketRepository - Data access layer for tickets table
 */
export class TicketRepository {
  constructor(private db: Db) {}

  /**
   * Generate a unique ticket number
   * Format: EVT-XXXXXXXX (8 random hex characters)
   */
  generateTicketNumber(): string {
    const uuid = randomUUID().replace(/-/g, '');
    return `EVT-${uuid.substring(0, 8).toUpperCase()}`;
  }

  /**
   * Create a ticket for a visitor
   */
  async createTicket(eventId: string, issuedToName: string, issuedToEmail: string): Promise<Ticket> {
    return this.mapToTicket(
      await insertRow(this.db, 'tickets', {
        event_id: eventId,
        ticket_number: this.generateTicketNumber(),
        issued_to_name: issuedToName,
        issued_to_email: issuedToEmail,
      })
    );
  }

  /**
   * Get ticket by internal UUID
   */
  async getTicketById(ticketId: string): Promise<Ticket | null> {
    const { rows } = await this.db.query('SELECT * FROM tickets WHERE id = $1', [ticketId]);
    return rows[0] ? this.mapToTicket(rows[0]) : null;
  }

  /**
   * Get ticket by ticket number
   */
  async getTicketByNumber(ticketNumber: string): Promise<Ticket | null> {
    const { rows } = await this.db.query('SELECT * FROM tickets WHERE ticket_number = $1', [ticketNumber]);
    return rows[0] ? this.mapToTicket(rows[0]) : null;
  }

  /**
   * Get a guest ticket for a specific event by email (user_id IS NULL)
   */
  async getGuestTicketForEvent(email: string, eventId: string): Promise<Ticket | null> {
    const { rows } = await this.db.query(
      `SELECT * FROM tickets WHERE user_id IS NULL AND issued_to_email = $1 AND event_id = $2
       ORDER BY issued_at LIMIT 1`,
      [email, eventId]
    );
    return rows[0] ? this.mapToTicket(rows[0]) : null;
  }

  /**
   * Find the ticket that belongs to a registration
   */
  async getTicketForRegistration(reg: {
    eventId: string;
    userId: string | null;
    email: string;
  }): Promise<Ticket | null> {
    if (!reg.userId) return this.getGuestTicketForEvent(reg.email, reg.eventId);
    const { rows } = await this.db.query(
      'SELECT * FROM tickets WHERE user_id = $1 AND event_id = $2 LIMIT 1',
      [reg.userId, reg.eventId]
    );
    return rows[0] ? this.mapToTicket(rows[0]) : null;
  }

  /**
   * Get all tickets for an event
   */
  async getEventTickets(eventId: string): Promise<Ticket[]> {
    const { rows } = await this.db.query(
      'SELECT * FROM tickets WHERE event_id = $1 ORDER BY issued_at DESC',
      [eventId]
    );
    return rows.map((row) => this.mapToTicket(row));
  }

  /**
   * Admin-only direct update of any ticket fields (no lifecycle order checks).
   * Used by admin to correct data or override status.
   */
  async adminUpdateTicket(
    ticketId: string,
    fields: {
      issuedToName?: string;
      issuedToEmail?: string;
      assignedToId?: string | null;
      assignedAt?: string | null;
      paymentStatus?: Ticket['paymentStatus'];
      paymentSentAt?: string | null;
      paidAt?: string | null;
      boardingStatus?: 'boarded' | null;
      boardedAt?: string | null;
      boardedById?: string | null;
    }
  ): Promise<Ticket> {
    const dbUpdates: any = {};
    if (fields.issuedToName !== undefined)  dbUpdates.issued_to_name = fields.issuedToName;
    if (fields.issuedToEmail !== undefined) dbUpdates.issued_to_email = fields.issuedToEmail;
    if ('assignedToId' in fields)           dbUpdates.assigned_to_id = fields.assignedToId;
    if ('assignedAt' in fields)             dbUpdates.assigned_at = fields.assignedAt;
    if ('paymentStatus' in fields)          dbUpdates.payment_status = fields.paymentStatus;
    if ('paymentSentAt' in fields)          dbUpdates.payment_sent_at = fields.paymentSentAt;
    if ('paidAt' in fields)                 dbUpdates.paid_at = fields.paidAt;
    if ('boardingStatus' in fields)         dbUpdates.boarding_status = fields.boardingStatus;
    if ('boardedAt' in fields)              dbUpdates.boarded_at = fields.boardedAt;
    if ('boardedById' in fields)            dbUpdates.boarded_by_id = fields.boardedById;

    return this.update(ticketId, dbUpdates);
  }

  /**
   * Delete a ticket
   */
  async deleteTicket(ticketId: string): Promise<void> {
    await this.db.query('DELETE FROM tickets WHERE id = $1', [ticketId]);
  }

  /**
   * Assign a ticket to a staff member (organizer / moderator / admin).
   */
  async assignTicket(ticketId: string, assignedToId: string): Promise<Ticket> {
    return this.update(ticketId, {
      assigned_to_id: assignedToId,
      assigned_at: new Date().toISOString(),
    });
  }

  /**
   * Mark payment details as sent to the attendee.
   */
  async markPaymentSent(ticketId: string): Promise<Ticket> {
    return this.update(ticketId, {
      payment_status: 'payment_sent',
      payment_sent_at: new Date().toISOString(),
    });
  }

  /**
   * Mark ticket as paid (manual confirmation by staff).
   */
  async markPaid(ticketId: string): Promise<Ticket> {
    return this.update(ticketId, {
      payment_status: 'paid',
      paid_at: new Date().toISOString(),
    });
  }

  /**
   * Mark ticket as boarded (QR scan or manual check-in at event entrance).
   * Atomic: two scanners cannot both board the same ticket.
   */
  async markBoarded(ticketId: string, boardedById: string): Promise<Ticket> {
    const { rows } = await this.db.query(
      `UPDATE tickets SET boarding_status = 'boarded', boarded_at = now(), boarded_by_id = $2
       WHERE id = $1 AND boarding_status IS NULL RETURNING *`,
      [ticketId, boardedById]
    );
    if (!rows[0]) throw new Error('Ticket has already been boarded');
    return this.mapToTicket(rows[0]);
  }

  private async update(ticketId: string, changes: Record<string, unknown>): Promise<Ticket> {
    const row = await updateRow(this.db, 'tickets', ticketId, changes);
    if (!row) throw new Error('Ticket not found');
    return this.mapToTicket(row);
  }

  /**
   * Map database row to Ticket model
   */
  private mapToTicket(row: any): Ticket {
    return {
      id: row.id,
      eventId: row.event_id,
      userId: row.user_id,
      ticketNumber: row.ticket_number,
      issuedAt: row.issued_at,
      issuedToName: row.issued_to_name || '',
      issuedToEmail: row.issued_to_email || '',
      // Lifecycle: Assignment
      assignedToId: row.assigned_to_id ?? null,
      assignedAt: row.assigned_at ?? null,
      // Lifecycle: Payment
      paymentStatus: row.payment_status ?? null,
      paymentSentAt: row.payment_sent_at ?? null,
      paidAt: row.paid_at ?? null,
      // Lifecycle: Boarding
      boardingStatus: row.boarding_status ?? null,
      boardedAt: row.boarded_at ?? null,
      boardedById: row.boarded_by_id ?? null,
      // Reminder tracking
      reminderCount: row.reminder_count ?? 0,
    };
  }

  /**
   * Search tickets by name, email, ticket number, or phone (whatsapp_number on registration).
   * Returns up to 20 results with event title.
   */
  async searchTickets(query: string): Promise<SearchTicketResult[]> {
    const { rows } = await this.db.query(
      `SELECT t.*, e.title AS event_title FROM tickets t JOIN events e ON e.id = t.event_id
       WHERE t.ticket_number ILIKE $1 OR t.issued_to_email ILIKE $1 OR t.issued_to_name ILIKE $1
          OR t.issued_to_email IN (SELECT email FROM event_registrations WHERE whatsapp_number ILIKE $1)
       ORDER BY t.issued_at DESC LIMIT 20`,
      [likePattern(query)]
    );
    return rows.map((row) => ({ ticket: this.mapToTicket(row), eventTitle: row.event_title ?? null }));
  }

  async incrementReminderCount(ticketId: string): Promise<Ticket> {
    const { rows } = await this.db.query(
      'UPDATE tickets SET reminder_count = reminder_count + 1 WHERE id = $1 RETURNING *',
      [ticketId]
    );
    if (!rows[0]) throw new Error('Ticket not found');
    return this.mapToTicket(rows[0]);
  }
}
