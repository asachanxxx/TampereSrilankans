-- Lets each event pick a registration form design (event-ui/src/forms/registry.ts)
-- and stores answers of a design that have no column of their own.
-- Safe to run more than once; it only adds two columns and keeps all data.
ALTER TABLE events ADD COLUMN IF NOT EXISTS registration_form_id TEXT NOT NULL DEFAULT 'default';
ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS extra_answers JSONB;
