# Registration form designs

Each event picks one design here (admin event form, "Registration form").
The id is stored in `events.registration_form_id`. Unknown ids show the default design.

- `registry.ts` – the master list (id, name, description). No React, so the server can use it.
- `components.ts` – id -> React component.
- `types.ts` – the props every design gets.
- `default/` – "Default", the standard form.

The register page (`app/events/[id]/register/page.tsx`) loads the event, shows the chosen
design, sends the answers and shows the ticket. A design only shows fields, checks them and
calls `onSubmit(data)`.

## Add a design

1. Copy `default/` to a new folder, e.g. `family-day/`, and change the form.
2. Add `{ id: "family-day", name: "...", description: "..." }` to `registrationFormDesigns` in `registry.ts`.
3. Add `"family-day": FamilyDayRegistrationForm` to the map in `components.ts`.

Answers that have a column (name, email, WhatsApp, spouse, children, meals, other preferences,
consent) go in the normal fields of `data`, so tickets, prices and reports keep working.
`fullName`, `email`, `whatsappNumber` (+358 or +94) and consent are always required by the server.
Any other answer goes in `data.extraAnswers`: `{ "T-shirt size": "M", "Volunteer": true }`
(at most 50 answers, key up to 100 characters, text up to 2000 characters; only text, numbers
and true/false). Staff see them in the attendee list. Never change or reuse the id of a design
that events already use.
