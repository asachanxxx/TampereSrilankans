import type { ComponentType } from "react";
import { DEFAULT_REGISTRATION_FORM_ID, resolveRegistrationFormId } from "./registry";
import type { RegistrationFormProps } from "./types";
import { DefaultRegistrationForm } from "./default/DefaultRegistrationForm";

/** Design id (from registry.ts) -> React component. Client code only. */
const registrationFormComponents: Record<string, ComponentType<RegistrationFormProps>> = {
  [DEFAULT_REGISTRATION_FORM_ID]: DefaultRegistrationForm,
};

/** The form component for an event; unknown ids get the default design. */
export function getRegistrationFormComponent(id: string | null | undefined): ComponentType<RegistrationFormProps> {
  return registrationFormComponents[resolveRegistrationFormId(id)] ?? DefaultRegistrationForm;
}
