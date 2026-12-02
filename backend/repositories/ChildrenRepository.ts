import type { Db } from '../lib/db';
import { RegistrationChild } from '../../event-ui/src/models/registration';

export class ChildrenRepository {
  constructor(private db: Db) {}

  /**
   * Save children for a ticket.
   */
  async saveChildren(ticketId: string, children: RegistrationChild[]): Promise<void> {
    if (!children || children.length === 0) return;

    await this.db.query(
      `INSERT INTO registration_children (ticket_id, child_name, child_age)
       SELECT $1::uuid, c.name, c.age FROM unnest($2::text[], $3::int[]) AS c(name, age)`,
      [ticketId, children.map((c) => c.childName.trim()), children.map((c) => c.childAge)]
    );
  }

  /**
   * Get all children for a ticket.
   */
  async getChildrenByTicketId(ticketId: string): Promise<RegistrationChild[]> {
    return (await this.getChildrenByTicketIds([ticketId]))[ticketId] ?? [];
  }

  /**
   * Get children for multiple ticket IDs in one query.
   * Returns a map of ticketId → RegistrationChild[]
   */
  async getChildrenByTicketIds(ticketIds: string[]): Promise<Record<string, RegistrationChild[]>> {
    if (ticketIds.length === 0) return {};

    const { rows } = await this.db.query(
      `SELECT id, ticket_id, child_name, child_age FROM registration_children
       WHERE ticket_id = ANY($1::uuid[]) ORDER BY created_at`,
      [ticketIds]
    );

    const map: Record<string, RegistrationChild[]> = {};
    for (const row of rows) {
      (map[row.ticket_id] ??= []).push({
        id: row.id,
        ticketId: row.ticket_id,
        childName: row.child_name,
        childAge: row.child_age,
      });
    }
    return map;
  }

  /**
   * Replace all children for a ticket (used by admin edit).
   */
  async replaceChildren(ticketId: string, children: RegistrationChild[]): Promise<void> {
    await this.db.query('DELETE FROM registration_children WHERE ticket_id = $1', [ticketId]);
    await this.saveChildren(ticketId, children);
  }
}
