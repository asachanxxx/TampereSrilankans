import { ValidationError } from './EventValidator';
import { ExtraAnswers, RegistrationFormData } from '../../event-ui/src/models/registration';

/** Limits for extraAnswers (answers of a form design that have no column). */
export const EXTRA_ANSWERS_MAX_KEYS = 50;
export const EXTRA_ANSWERS_MAX_KEY_LENGTH = 100;
export const EXTRA_ANSWERS_MAX_VALUE_LENGTH = 2000;

/**
 * RegistrationValidator - Validates registration requests
 */
export class RegistrationValidator {
  /**
   * Validate registration request
   */
  static validateRegistration(userId: string | null, eventId: string): void {
    // userId may be null for guest registrations
    if (userId !== null) {
      if (!userId || userId.trim().length === 0) {
        throw new ValidationError('User ID is required', 'userId');
      }
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(userId)) {
        throw new ValidationError('Invalid user ID format', 'userId');
      }
    }

    if (!eventId || eventId.trim().length === 0) {
      throw new ValidationError('Event ID is required', 'eventId');
    }

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(eventId)) {
      throw new ValidationError('Invalid event ID format', 'eventId');
    }
  }

  /**
   * Validate ticket generation parameters
   */
  static validateTicketGeneration(
    userId: string | null,
    eventId: string,
    issuedToName: string,
    issuedToEmail: string
  ): void {
    this.validateRegistration(userId, eventId);

    if (!issuedToName || issuedToName.trim().length === 0) {
      throw new ValidationError('Name is required for ticket', 'issuedToName');
    }

    if (!issuedToEmail || issuedToEmail.trim().length === 0) {
      throw new ValidationError('Email is required for ticket', 'issuedToEmail');
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(issuedToEmail)) {
      throw new ValidationError('Invalid email format', 'issuedToEmail');
    }
  }

  /**
   * Validate extraAnswers, if given: a plain object of up to 50 keys
   * (each 1-100 characters) with string (max 2000 characters), number or boolean values.
   */
  static validateExtraAnswers(value: unknown): asserts value is ExtraAnswers | undefined | null {
    if (value === undefined || value === null) return;
    if (typeof value !== 'object' || Array.isArray(value) || Object.getPrototypeOf(value) !== Object.prototype) {
      throw new ValidationError('extraAnswers must be an object', 'extraAnswers');
    }
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length > EXTRA_ANSWERS_MAX_KEYS) {
      throw new ValidationError(`extraAnswers can have at most ${EXTRA_ANSWERS_MAX_KEYS} answers`, 'extraAnswers');
    }
    for (const [key, v] of entries) {
      if (key.length === 0 || key.length > EXTRA_ANSWERS_MAX_KEY_LENGTH) {
        throw new ValidationError(`extraAnswers keys must be 1 to ${EXTRA_ANSWERS_MAX_KEY_LENGTH} characters`, 'extraAnswers');
      }
      if (typeof v === 'string') {
        if (v.length > EXTRA_ANSWERS_MAX_VALUE_LENGTH) {
          throw new ValidationError(`extraAnswers "${key}" is too long (max ${EXTRA_ANSWERS_MAX_VALUE_LENGTH} characters)`, 'extraAnswers');
        }
      } else if (typeof v === 'number') {
        if (!Number.isFinite(v)) {
          throw new ValidationError(`extraAnswers "${key}" must be a finite number`, 'extraAnswers');
        }
      } else if (typeof v !== 'boolean') {
        throw new ValidationError(`extraAnswers "${key}" must be text, a number or true/false`, 'extraAnswers');
      }
    }
  }

  /**
   * Validate registration form data fields
   */
  static validateRegistrationData(data: RegistrationFormData): void {
    if (!data.fullName || data.fullName.trim().length === 0) {
      throw new ValidationError('Full name is required', 'fullName');
    }

    if (!data.email || data.email.trim().length === 0) {
      throw new ValidationError('Email is required', 'email');
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(data.email)) {
      throw new ValidationError('Invalid email format', 'email');
    }

    if (data.childrenUnder7Count !== undefined && (data.childrenUnder7Count < 0 || !Number.isInteger(data.childrenUnder7Count))) {
      throw new ValidationError('Children under 7 count must be a non-negative integer', 'childrenUnder7Count');
    }

    if (data.childrenOver7Count !== undefined && (data.childrenOver7Count < 0 || !Number.isInteger(data.childrenOver7Count))) {
      throw new ValidationError('Children over 7 count must be a non-negative integer', 'childrenOver7Count');
    }

    if (data.vegetarianMealCount !== undefined && (data.vegetarianMealCount < 0 || !Number.isInteger(data.vegetarianMealCount))) {
      throw new ValidationError('Vegetarian meal count must be a non-negative integer', 'vegetarianMealCount');
    }

    if (data.nonVegetarianMealCount !== undefined && (data.nonVegetarianMealCount < 0 || !Number.isInteger(data.nonVegetarianMealCount))) {
      throw new ValidationError('Non-vegetarian meal count must be a non-negative integer', 'nonVegetarianMealCount');
    }

    if (data.kidsMealCount !== undefined && (data.kidsMealCount < 0 || !Number.isInteger(data.kidsMealCount))) {
      throw new ValidationError('Kids meal count must be a non-negative integer', 'kidsMealCount');
    }

    if (!data.whatsappNumber || data.whatsappNumber.trim().length === 0) {
      throw new ValidationError('WhatsApp number is required', 'whatsappNumber');
    }

    const whatsappPattern = /^\+358\d{6,12}$|^\+94\d{7,12}$/;
    if (!whatsappPattern.test(data.whatsappNumber.replace(/\s/g, ''))) {
      throw new ValidationError('WhatsApp number must start with +358 (Finnish) or +94 (Sri Lankan)', 'whatsappNumber');
    }

    this.validateExtraAnswers(data.extraAnswers);

    if (!data.consentToStorePersonalData) {
      throw new ValidationError('You must consent to storing personal data to register', 'consentToStorePersonalData');
    }
  }
}
