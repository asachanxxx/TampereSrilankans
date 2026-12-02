import type { Event } from "@/models/event";
import type { RegistrationFormData } from "@/models/registration";

export type RegistrationMessageType = "error" | "info" | "warning";

/** Props every registration form design gets from the register page. */
export type RegistrationFormProps = {
  event: Event;
  /** Age limit for children (site setting children_age_threshold, default 7). */
  childrenAgeThreshold: number;
  /** True while the page is sending the registration; disable inputs. */
  submitting: boolean;
  /** Shows the page's message dialog (for validation errors). */
  showMessage: (type: RegistrationMessageType, title: string, body: string) => void;
  /**
   * Call with the answers when the visitor submits and they are valid.
   * Answers with a column go in the normal fields; any other answers go in
   * data.extraAnswers (string keys; string, number or boolean values).
   */
  onSubmit: (data: RegistrationFormData) => void;
  onCancel: () => void;
};
