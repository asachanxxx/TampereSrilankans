-- Tampere Sri Lankans - schema for plain PostgreSQL.
-- Access control lives in the server code; only the app connects to this database.

-- Staff who have signed in. id is the Keycloak user id ("sub").
CREATE TABLE profiles (
  id           UUID PRIMARY KEY,
  display_name TEXT NOT NULL,
  email        TEXT,
  role         TEXT NOT NULL DEFAULT 'user'
                 CHECK (role IN ('user','member','moderator','organizer','admin')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Server-side login sessions. id is a SHA-256 of the cookie value; tokens are encrypted.
CREATE TABLE staff_sessions (
  id            TEXT PRIMARY KEY,
  user_id       UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  refresh_token TEXT NOT NULL,
  id_token      TEXT NOT NULL,
  checked_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at    TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_staff_sessions_expires ON staff_sessions(expires_at);

CREATE TABLE permissions (
  id          TEXT PRIMARY KEY,
  category    TEXT NOT NULL,
  description TEXT NOT NULL
);

CREATE TABLE role_permissions (
  role          TEXT NOT NULL CHECK (role IN ('user','member','organizer','moderator','admin')),
  permission_id TEXT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role, permission_id)
);

INSERT INTO permissions (id, category, description) VALUES
  ('events:view_private',    'events',        'View private/hidden events'),
  ('events:create',          'events',        'Create new events'),
  ('events:edit',            'events',        'Edit any event'),
  ('events:delete',          'events',        'Delete any event'),
  ('registrations:view_all', 'registrations', 'View all users'' registrations'),
  ('tickets:view_all',       'tickets',       'View all tickets'),
  ('tickets:manage',         'tickets',       'Assign tickets and manage payment lifecycle'),
  ('tickets:board',          'tickets',       'Mark tickets as boarded at event entrance'),
  ('users:manage',           'users',         'Manage user roles'),
  ('permissions:manage',     'permissions',   'Manage role permissions');

INSERT INTO role_permissions (role, permission_id) VALUES
  ('organizer', 'events:create'), ('organizer', 'events:edit'),
  ('organizer', 'tickets:manage'), ('organizer', 'tickets:board'),
  ('moderator', 'events:view_private'), ('moderator', 'events:create'),
  ('moderator', 'events:edit'), ('moderator', 'events:delete'),
  ('moderator', 'registrations:view_all'), ('moderator', 'tickets:view_all'),
  ('moderator', 'tickets:manage'), ('moderator', 'tickets:board');
INSERT INTO role_permissions (role, permission_id) SELECT 'admin', id FROM permissions;

CREATE TABLE events (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title                TEXT NOT NULL,
  subtitle             TEXT,
  event_date           DATE NOT NULL,
  date_tbc             BOOLEAN NOT NULL DEFAULT false,  -- only the month of event_date is known
  time_tbc             BOOLEAN NOT NULL DEFAULT false,  -- start/end time not known yet
  rating_average       NUMERIC(3,2) CHECK (rating_average >= 0 AND rating_average <= 5),
  rating_count         INTEGER DEFAULT 0 CHECK (rating_count >= 0),
  status_id            TEXT NOT NULL,
  category_id          TEXT NOT NULL,
  visibility_id        TEXT NOT NULL,
  start_at             TIMESTAMPTZ NOT NULL,
  end_at               TIMESTAMPTZ,
  location_name        TEXT,
  city                 TEXT,
  cover_image_url      TEXT,
  short_description    TEXT NOT NULL,
  description          TEXT NOT NULL,
  about_section_title  TEXT,
  organizer_name       TEXT NOT NULL,
  payment_instructions JSONB,
  registration_form_id TEXT NOT NULL DEFAULT 'default',  -- form design id from event-ui/src/forms/registry.ts
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- user_id is only for old records of visitors who had accounts; new ones are NULL.
CREATE TABLE event_registrations (
  id                             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id                       UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id                        UUID,
  registered_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
  full_name                      TEXT NOT NULL,
  whatsapp_number                TEXT,
  email                          TEXT NOT NULL,
  spouse_name                    TEXT,
  children_under_7_count         INT NOT NULL DEFAULT 0,
  children_over_7_count          INT NOT NULL DEFAULT 0,
  children_names_and_ages        TEXT,
  vegetarian_meal_count          INT NOT NULL DEFAULT 0,
  non_vegetarian_meal_count      INT NOT NULL DEFAULT 0,
  kids_meal_count                INT NOT NULL DEFAULT 0,
  other_preferences              TEXT,
  consent_to_store_personal_data BOOLEAN NOT NULL DEFAULT false,
  extra_answers                  JSONB,  -- answers of a form design that have no column of their own
  UNIQUE (event_id, user_id)
);
CREATE UNIQUE INDEX idx_registrations_guest_email
  ON event_registrations(event_id, email) WHERE user_id IS NULL;

CREATE TABLE tickets (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id        UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id         UUID,
  ticket_number   TEXT NOT NULL UNIQUE,
  issued_to_name  TEXT NOT NULL DEFAULT '',
  issued_to_email TEXT NOT NULL DEFAULT '',
  issued_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  assigned_to_id  UUID REFERENCES profiles(id) ON DELETE SET NULL,
  assigned_at     TIMESTAMPTZ,
  payment_status  TEXT CHECK (payment_status IN ('payment_sent','paid','paid_bonus','not_coming')),
  payment_sent_at TIMESTAMPTZ,
  paid_at         TIMESTAMPTZ,
  boarding_status TEXT CHECK (boarding_status IN ('boarded')),
  boarded_at      TIMESTAMPTZ,
  boarded_by_id   UUID REFERENCES profiles(id) ON DELETE SET NULL,
  reminder_count  INT NOT NULL DEFAULT 0
);

CREATE TABLE registration_children (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id  UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  child_name TEXT NOT NULL,
  child_age  INT NOT NULL CHECK (child_age >= 0 AND child_age <= 18),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE app_config (
  key         TEXT PRIMARY KEY,
  value       TEXT NOT NULL,
  description TEXT,
  updated_at  TIMESTAMPTZ DEFAULT now()
);
INSERT INTO app_config (key, value, description) VALUES
  ('children_age_threshold', '7', 'Age boundary separating younger and older children in registrations.'),
  ('ticket_base_url', '', 'Base URL for ticket links. Empty = the address the visitor is using.'),
  ('ticket_save_message', 'Save your ticket number — you will need it when boarding the event.', 'Reminder shown after registration.');

CREATE INDEX idx_events_visibility            ON events(visibility_id);
CREATE INDEX idx_events_date                  ON events(event_date);
CREATE INDEX idx_registrations_event          ON event_registrations(event_id);
CREATE INDEX idx_tickets_event                ON tickets(event_id);
CREATE INDEX idx_tickets_assigned_to          ON tickets(assigned_to_id);
CREATE INDEX idx_registration_children_ticket ON registration_children(ticket_id);
