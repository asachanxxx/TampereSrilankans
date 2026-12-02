import { Db, insertRow, updateRow } from '../lib/db';
import { Registration, RegistrationFormData } from '../../event-ui/src/models/registration';

/**
 * RegistrationRepository - Data access layer for event_registrations table
 */
export class RegistrationRepository {
  constructor(private db: Db) {}

  /**
   * Register a visitor for an event.
   * Returns null if the email is already registered (unique index).
   */
  async registerGuest(eventId: string, data: RegistrationFormData): Promise<Registration | null> {
    try {
      const row = await insertRow(this.db, 'event_registrations', {
        user_id: null,
        event_id: eventId,
        full_name: data.fullName,
        whatsapp_number: data.whatsappNumber ?? null,
        email: data.email,
        spouse_name: data.spouseName ?? null,
        children_under_7_count: data.childrenUnder7Count ?? 0,
        children_over_7_count: data.childrenOver7Count ?? 0,
        children_names_and_ages: data.childrenNamesAndAges ?? null,
        vegetarian_meal_count: data.vegetarianMealCount ?? 0,
        non_vegetarian_meal_count: data.nonVegetarianMealCount ?? 0,
        kids_meal_count: data.kidsMealCount ?? 0,
        other_preferences: data.otherPreferences ?? null,
        consent_to_store_personal_data: data.consentToStorePersonalData,
        // Only when there are answers, so plain registrations work even before 003_registration_forms.sql
        ...(data.extraAnswers && Object.keys(data.extraAnswers).length > 0
          ? { extra_answers: JSON.stringify(data.extraAnswers) }
          : {}),
      });
      return this.mapToRegistration(row);
    } catch (error: any) {
      if (error.code === '23505') return null; // unique_violation
      throw error;
    }
  }

  /**
   * Check if an email is already registered for an event
   */
  async isEmailRegisteredForEvent(email: string, eventId: string): Promise<boolean> {
    const { rows } = await this.db.query(
      'SELECT 1 FROM event_registrations WHERE email = $1 AND event_id = $2 LIMIT 1',
      [email, eventId]
    );
    return rows.length > 0;
  }

  /**
   * Get all registrations for an event
   */
  async getEventRegistrations(eventId: string): Promise<Registration[]> {
    const { rows } = await this.db.query(
      'SELECT * FROM event_registrations WHERE event_id = $1 ORDER BY registered_at DESC',
      [eventId]
    );
    return rows.map(this.mapToRegistration);
  }

  /**
   * Get registration count for an event
   */
  async getEventRegistrationCount(eventId: string): Promise<number> {
    const { rows } = await this.db.query(
      'SELECT count(*)::int AS n FROM event_registrations WHERE event_id = $1',
      [eventId]
    );
    return rows[0].n;
  }

  /**
   * Update editable fields on a registration (admin only — no role check here, enforce in service/route)
   */
  async updateRegistration(
    registrationId: string,
    fields: {
      fullName?: string;
      email?: string;
      whatsappNumber?: string | null;
      spouseName?: string | null;
      childrenUnder7Count?: number;
      childrenOver7Count?: number;
      childrenNamesAndAges?: string | null;
      vegetarianMealCount?: number;
      nonVegetarianMealCount?: number;
      kidsMealCount?: number;
      otherPreferences?: string | null;
    }
  ): Promise<Registration> {
    const dbUpdates: any = {};
    if (fields.fullName !== undefined)              dbUpdates.full_name = fields.fullName;
    if (fields.email !== undefined)                 dbUpdates.email = fields.email;
    if ('whatsappNumber' in fields)                 dbUpdates.whatsapp_number = fields.whatsappNumber ?? null;
    if ('spouseName' in fields)                     dbUpdates.spouse_name = fields.spouseName ?? null;
    if (fields.childrenUnder7Count !== undefined)   dbUpdates.children_under_7_count = fields.childrenUnder7Count;
    if (fields.childrenOver7Count !== undefined)    dbUpdates.children_over_7_count = fields.childrenOver7Count;
    if ('childrenNamesAndAges' in fields)           dbUpdates.children_names_and_ages = fields.childrenNamesAndAges ?? null;
    if (fields.vegetarianMealCount !== undefined)   dbUpdates.vegetarian_meal_count = fields.vegetarianMealCount;
    if (fields.nonVegetarianMealCount !== undefined) dbUpdates.non_vegetarian_meal_count = fields.nonVegetarianMealCount;
    if (fields.kidsMealCount !== undefined)          dbUpdates.kids_meal_count = fields.kidsMealCount;
    if ('otherPreferences' in fields)               dbUpdates.other_preferences = fields.otherPreferences ?? null;

    const row = await updateRow(this.db, 'event_registrations', registrationId, dbUpdates);
    if (!row) throw new Error('Registration not found');
    return this.mapToRegistration(row);
  }

  /**
   * Get registration linked to a ticket (by userId+eventId for old account-based ones, email+eventId otherwise).
   * Returns null if not found — callers should handle gracefully.
   */
  async getRegistrationForTicket(
    userId: string | null,
    email: string,
    eventId: string
  ): Promise<Registration | null> {
    const { rows } = userId
      ? await this.db.query(
          'SELECT * FROM event_registrations WHERE event_id = $1 AND user_id = $2 LIMIT 1',
          [eventId, userId]
        )
      : await this.db.query(
          'SELECT * FROM event_registrations WHERE event_id = $1 AND user_id IS NULL AND email = $2 LIMIT 1',
          [eventId, email]
        );
    return rows[0] ? this.mapToRegistration(rows[0]) : null;
  }

  /**
   * Get registration by ID
   */
  async getRegistrationById(registrationId: string): Promise<Registration | null> {
    const { rows } = await this.db.query('SELECT * FROM event_registrations WHERE id = $1', [registrationId]);
    return rows[0] ? this.mapToRegistration(rows[0]) : null;
  }

  /**
   * Map database row to Registration model
   */
  private mapToRegistration(row: any): Registration {
    return {
      id: row.id,
      eventId: row.event_id,
      userId: row.user_id,
      registeredAt: row.registered_at,
      fullName: row.full_name,
      whatsappNumber: row.whatsapp_number ?? undefined,
      email: row.email,
      spouseName: row.spouse_name ?? undefined,
      childrenUnder7Count: row.children_under_7_count ?? 0,
      childrenOver7Count: row.children_over_7_count ?? 0,
      childrenNamesAndAges: row.children_names_and_ages ?? undefined,
      vegetarianMealCount: row.vegetarian_meal_count ?? 0,
      nonVegetarianMealCount: row.non_vegetarian_meal_count ?? 0,
      kidsMealCount: row.kids_meal_count ?? 0,
      otherPreferences: row.other_preferences ?? undefined,
      consentToStorePersonalData: row.consent_to_store_personal_data,
      extraAnswers: row.extra_answers ?? null,
    };
  }
}
