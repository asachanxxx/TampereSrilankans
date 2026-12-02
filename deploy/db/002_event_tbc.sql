-- Lets an event show "to be confirmed" for its date or time.
-- Safe to run more than once; it only adds two columns and keeps all data.
ALTER TABLE events ADD COLUMN IF NOT EXISTS date_tbc BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE events ADD COLUMN IF NOT EXISTS time_tbc BOOLEAN NOT NULL DEFAULT false;
