/**
 * Master list of registration form designs.
 *
 * Metadata only (no React), so server code and validators can import it.
 * The React component for each design is in ./components.ts.
 * See README.md in this folder for how to add a design.
 */

export type RegistrationFormDesign = {
  /** Stored in events.registration_form_id. Never change an id once events use it. */
  id: string;
  /** Shown to staff in the event form dropdown. */
  name: string;
  /** Short help text for staff. */
  description: string;
};

export const DEFAULT_REGISTRATION_FORM_ID = "default";

export const registrationFormDesigns: RegistrationFormDesign[] = [
  {
    id: DEFAULT_REGISTRATION_FORM_ID,
    name: "Default",
    description: "Name, email, WhatsApp, spouse, children and data consent.",
  },
];

export function isKnownRegistrationFormId(id: unknown): id is string {
  return typeof id === "string" && registrationFormDesigns.some((d) => d.id === id);
}

/** The design id to use for an event; unknown or missing ids fall back to the default. */
export function resolveRegistrationFormId(id: string | null | undefined): string {
  return isKnownRegistrationFormId(id) ? id : DEFAULT_REGISTRATION_FORM_ID;
}
