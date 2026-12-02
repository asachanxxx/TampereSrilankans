import type { Db } from '../lib/db';
import { Registration, RegistrationFormData } from '../../event-ui/src/models/registration';
import { AppUser } from '../../event-ui/src/models/user';
import { RegistrationRepository } from '../repositories/RegistrationRepository';
import { EventRepository } from '../repositories/EventRepository';
import { RegistrationValidator } from '../validators/RegistrationValidator';
import { isAdmin } from '../policies/accessControl';
import { TicketService } from './TicketService';
import { ChildrenRepository } from '../repositories/ChildrenRepository';
import { Ticket } from '../../event-ui/src/models/ticket';

/**
 * RegistrationService - Business logic for event registrations
 */
export class RegistrationService {
  private registrationRepo: RegistrationRepository;
  private eventRepo: EventRepository;
  private ticketService: TicketService;
  private childrenRepo: ChildrenRepository;

  constructor(private db: Db) {
    this.registrationRepo = new RegistrationRepository(db);
    this.eventRepo = new EventRepository(db);
    this.ticketService = new TicketService(db);
    this.childrenRepo = new ChildrenRepository(db);
  }

  /**
   * Get all registrations for an event (admin only)
   */
  async getEventRegistrations(eventId: string, user: AppUser | null): Promise<Registration[]> {
    // Only admins can view event registrations
    if (!isAdmin(user)) {
      throw new Error('Only admins can view event registrations');
    }

    return this.registrationRepo.getEventRegistrations(eventId);
  }

  /**
   * Get registration count for an event
   * Public information
   */
  async getEventRegistrationCount(eventId: string): Promise<number> {
    return this.registrationRepo.getEventRegistrationCount(eventId);
  }

  /**
   * Register a guest (non-authenticated user) for an event.
   * Creates registration and ticket records with user_id = NULL.
   * Returns the generated ticket so the caller can email the link.
   */
  async registerGuest(eventId: string, formData: RegistrationFormData): Promise<{ registration: Registration; ticket: Ticket }> {
    // Validate inputs
    RegistrationValidator.validateRegistrationData(formData);

    if (!eventId || eventId.trim().length === 0) {
      throw new Error('Event ID is required');
    }

    // Check event exists
    const event = await this.eventRepo.getEventById(eventId);
    if (!event) {
      throw new Error('Event not found');
    }

    // Only allow registration when event is ongoing
    if (event.statusId !== 'ongoing') {
      throw new Error('Registration is not open for this event');
    }

    // Check duplicate guest registration by email
    const existingByEmail = await this.registrationRepo.isEmailRegisteredForEvent(formData.email, eventId);
    if (existingByEmail) {
      throw new Error('This email address is already registered for this event');
    }

    // Insert registration with user_id = null
    const registration = await this.registrationRepo.registerGuest(eventId, formData);
    if (!registration) {
      throw new Error('Registration failed');
    }

    // Generate ticket with user_id = null
    const ticket = await this.ticketService.generateTicket(
      eventId,
      formData.fullName,
      formData.email
    );

    // Save structured children details
    if (formData.children && formData.children.length > 0) {
      try {
        await this.childrenRepo.saveChildren(ticket.id, formData.children);
      } catch (error) {
        console.error('Failed to save children details:', error);
      }
    }

    return { registration, ticket };
  }
}
