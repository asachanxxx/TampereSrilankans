// Local setup: node deploy/local/setup.mjs
// Creates secrets (once), starts PostgreSQL + Keycloak, adds test staff and a sample event,
// and writes event-ui/.env.local. Safe to run again.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const envFile = join(here, '.env');
const appEnvFile = join(here, '../../event-ui/.env.local');
const compose = (...args) => execFileSync('docker', ['compose', ...args], { cwd: here, encoding: 'utf8' });

if (!existsSync(envFile)) {
  const names = ['POSTGRES_PASSWORD', 'APP_DB_PASSWORD', 'KEYCLOAK_DB_PASSWORD', 'KEYCLOAK_ADMIN_PASSWORD',
    'KEYCLOAK_CLIENT_SECRET', 'SESSION_SECRET', 'TEST_STAFF_PASSWORD'];
  writeFileSync(envFile, names.map((n) => `${n}=${randomBytes(24).toString('hex')}`).join('\n') + '\n');
  console.log('created', envFile);
}
const env = Object.fromEntries(readFileSync(envFile, 'utf8').trim().split(/\r?\n/).map((l) => l.split('=')));

compose('up', '-d');

process.stdout.write('waiting for Keycloak');
for (let i = 0; ; i++) {
  try {
    if ((await fetch('http://localhost:8082/realms/tampere')).ok) break;
  } catch { /* not up yet */ }
  if (i > 90) throw new Error('Keycloak did not start; see: docker logs tampere-local-keycloak-1');
  process.stdout.write('.');
  await new Promise((r) => setTimeout(r, 2000));
}
console.log(' ok');

// Test staff, through Keycloak's admin API
const base = 'http://localhost:8082';
const token = (await (await fetch(`${base}/realms/master/protocol/openid-connect/token`, {
  method: 'POST',
  body: new URLSearchParams({
    grant_type: 'password', client_id: 'admin-cli', username: 'admin', password: env.KEYCLOAK_ADMIN_PASSWORD,
  }),
})).json()).access_token;
const kc = async (path, method = 'GET', body) => {
  const res = await fetch(`${base}/admin/realms/tampere${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (!res.ok && res.status !== 409) throw new Error(`${method} ${path}: ${res.status} ${await res.text()}`);
  return res.status === 200 ? res.json() : null;
};
for (const name of ['admin', 'moderator', 'organizer', 'norole']) {
  const username = `test-${name}`;
  await kc('/users', 'POST', {
    username, email: `${username}@local.test`, emailVerified: true, enabled: true,
    firstName: 'Test', lastName: name[0].toUpperCase() + name.slice(1),
    credentials: [{ type: 'password', value: env.TEST_STAFF_PASSWORD, temporary: false }],
  });
  if (name === 'norole') continue;
  const [user] = await kc(`/users?exact=true&username=${username}`);
  const role = await kc(`/roles/${name}`);
  await kc(`/users/${user.id}/role-mappings/realm`, 'POST', [role]);
}

compose('exec', '-T', 'postgres', 'psql', '-q', '-U', 'postgres', '-d', 'tampere', '-c', `
  INSERT INTO events (title, subtitle, event_date, status_id, category_id, visibility_id, start_at, end_at,
    location_name, city, short_description, description, organizer_name, payment_instructions)
  SELECT 'Local Test Event', 'Sample data', '2027-04-14', 'ongoing', 'community', 'public',
    '2027-04-14 12:00+03', '2027-04-14 20:00+03', 'Test Hall', 'Tampere', 'Sample event for local testing',
    'This event exists only in your local database.', 'Local Test',
    '{"bankName":"Test Bank","iban":"TEST","accountHolder":"Local Test","amountPerPerson":9,"currency":"EUR","referenceFormat":"TICKET-{ticket_number}","paymentDeadlineDays":7,"adultTicketPrice":9,"childTicketPrice":6}'
  WHERE NOT EXISTS (SELECT 1 FROM events)`);

const appEnv = `# Written by deploy/local/setup.mjs
DATABASE_URL=postgresql://tampere:${env.APP_DB_PASSWORD}@127.0.0.1:5434/tampere
APP_URL=http://localhost:3001
KEYCLOAK_ISSUER=http://localhost:8082/realms/tampere
KEYCLOAK_CLIENT_ID=tampere-site
KEYCLOAK_CLIENT_SECRET=${env.KEYCLOAK_CLIENT_SECRET}
SESSION_SECRET=${env.SESSION_SECRET}
`;
if (existsSync(appEnvFile) && !readFileSync(appEnvFile, 'utf8').startsWith('# Written by deploy/local')) {
  console.log(`\n${appEnvFile} already exists and was left alone. It needs:\n` +
    'the settings listed in event-ui/.env.example (values are in deploy/local/.env)');
} else {
  writeFileSync(appEnvFile, appEnv);
}
console.log('\nTest staff: test-admin, test-moderator, test-organizer (password: TEST_STAFF_PASSWORD in deploy/local/.env)');
console.log('Now run: cd event-ui && npx next dev -p 3001 -H localhost');
