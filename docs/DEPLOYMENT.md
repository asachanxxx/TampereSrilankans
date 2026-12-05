# Deployment guide

How the Tampere Sri Lankans website runs on the test server, and how to install, update,
back up and remove it. For short copy-paste commands see [CHEATSHEET.md](CHEATSHEET.md).

## Contents

1. [What runs where](#1-what-runs-where)
2. [Rules for the test server](#2-rules-for-the-test-server)
3. [One-time preparation](#3-one-time-preparation)
4. [First deployment](#4-first-deployment)
5. [Staff accounts (Keycloak)](#5-staff-accounts-keycloak)
6. [Events](#6-events)
7. [Deploy a new version](#7-deploy-a-new-version)
8. [Backups and restore](#8-backups-and-restore)
9. [Move to a real domain](#9-move-to-a-real-domain)
10. [Remove everything after the event](#10-remove-everything-after-the-event)
11. [Troubleshooting](#11-troubleshooting)
12. [Local development](#12-local-development)
13. [How staff login works](#13-how-staff-login-works)

**Where to run a command.** Every block says where:

- **PC**: your own computer, in a terminal (Git Bash works on Windows).
- **Server**: on the server as user `ops`. Get there from your PC with `ssh operiq-test`.

The project owner runs all server commands. Never paste passwords or tokens into a chat, an
issue or a file in this repo.

---

## 1. What runs where

| Part | What it is | Address |
|---|---|---|
| Website | Next.js app, image `ghcr.io/asachanxxx/tampere-site:<N>` | https://www.tamperesrilankans.fi |
| Keycloak | Staff login (only the login pages are public) | https://auth.tamperesrilankans.fi |
| PostgreSQL | Two databases: `tampere` (website) and `keycloak` | inside the cluster only |
| Backup | Nightly dump of both databases at 03:00, kept 14 days | inside the cluster only |

- Server: Hetzner, IP `37.27.151.74`, k3s (a small Kubernetes). SSH alias `operiq-test`, user `ops`.
- Everything lives in the Kubernetes namespace `tampere-site`.
- The files that describe it are in `deploy/k8s/`, applied in file-name order:

| File | Contents |
|---|---|
| `00-namespace.yaml` | The namespace `tampere-site` |
| `10-postgres.yaml` | PostgreSQL (5 GB disk `postgres-data`) |
| `20-keycloak.yaml` | Keycloak, imports the realm `tampere` on first start |
| `30-website.yaml` | The website, image tag is set here |
| `40-ingress.yaml` | Public addresses and the Let's Encrypt certificate |
| `50-network-policy.yaml` | Firewall inside the cluster: only Traefik reaches website/Keycloak; only website, Keycloak and backup reach PostgreSQL |
| `60-backup.yaml` | Nightly backup job and its 2 GB disk `postgres-backups` |

Domain: `tamperesrilankans.fi` (DNS at Zone.fi): A records for `@`, `www` and `auth` point to
`37.27.151.74`. `https://tamperesrilankans.fi` redirects to `https://www.tamperesrilankans.fi`.
Before the domain we used the free `sslip.io` names; see [section 9](#9-move-to-a-real-domain) for how to change names.

Memory: our part uses about 0.8 GB (Keycloak ~600 MB, PostgreSQL ~60 MB, website ~75 MB).
Limits: website 512Mi, Keycloak 768Mi (Java heap max 384 MB), PostgreSQL 512Mi, backup job 256Mi.

**Railway.** The old setup deployed the `main` branch to Railway (`railway.json`). Do not merge
`feat/postgres-keycloak` into `main` until the live data has been moved, or the old live site breaks.

## 2. Rules for the test server

This is OperIQ's **test** server. We are a guest on it.

- Never touch the namespace `operiq` or anything under `/opt/operiq`.
- Never use the host names `*.test.toimora.com`, `toimora.com` or `www.toimora.com`.
- No secrets in files. Secrets are only made on the server with `kubectl create secret`.
- Use only our own namespace `tampere-site`.
- The server already has Traefik (web traffic) and cert-manager with the ClusterIssuers
  `letsencrypt-prod` and `letsencrypt-staging`.
- Disks use the storage class `local-path` (the default). **Deleting the disk (PVC) or the
  namespace deletes the data.**

---

## 3. One-time preparation

### 3.1 GitHub token for pushing the image (PC)

The image is a private GitHub package. To push it you need a token.

1. Open https://github.com/settings/tokens/new (a *classic* token).
2. Tick **write:packages** (this also ticks read:packages). Choose an expiry date. Create it.
3. Copy the token. Do not save it in any file.

Log in once on the PC:

```bash
# PC
docker login ghcr.io -u asachanxxx
```

At the `Password:` prompt, paste the token and press Enter. Docker remembers the login.

### 3.2 Build and push the image (PC)

Run in the repo folder (the root, not `event-ui/`). The number is the version; the current version
is `6`, so the next one is `7` (see the history in 7.1).

```bash
# PC, in the repo root
docker build -f deploy/Dockerfile.production -t ghcr.io/asachanxxx/tampere-site:7 .
docker push ghcr.io/asachanxxx/tampere-site:7
```

No settings or secrets are baked into the image; they are given at run time. So the same image
works for any domain.

### 3.3 Copy the repo to the server (Server)

The server needs the `deploy/` files. Put the copy in your home folder, **not** inside `/opt/operiq`.

```bash
# Server
git clone -b feat/postgres-keycloak https://github.com/asachanxxx/TampereSrilankans.git ~/tampere-site
cd ~/tampere-site
```

All later server commands are run in `~/tampere-site`.

### 3.4 Check the server (Server)

Check there is room. We need about 1 GB of free memory and a few GB of disk.

```bash
# Server
free -h
df -h /
kubectl top nodes
```

Check that what we depend on exists:

```bash
# Server
kubectl get crd | grep -i middleware   # Traefik Middleware type must exist
kubectl get clusterissuer              # letsencrypt-prod must be READY True
kubectl get storageclass               # local-path (default)
kubectl get ingressclass               # traefik
kubectl get ns tampere-site            # first time: "NotFound" is correct
```

---

## 4. First deployment

### 4.1 Namespace, secrets and config (Server)

Passwords are made on the server with `openssl rand` and go straight into Kubernetes secrets.
Nobody needs to know them.

```bash
# Server, in ~/tampere-site
kubectl apply -f deploy/k8s/00-namespace.yaml

APP_DB_PASSWORD=$(openssl rand -hex 24)
kubectl -n tampere-site create secret generic tampere-db --from-literal=POSTGRES_PASSWORD=$(openssl rand -hex 24) --from-literal=APP_DB_PASSWORD=$APP_DB_PASSWORD --from-literal=KEYCLOAK_DB_PASSWORD=$(openssl rand -hex 24)
kubectl -n tampere-site create secret generic tampere-site --from-literal=DATABASE_URL=postgresql://tampere:$APP_DB_PASSWORD@postgres:5432/tampere --from-literal=SESSION_SECRET=$(openssl rand -hex 32)
unset APP_DB_PASSWORD

kubectl -n tampere-site create secret generic tampere-keycloak --from-literal=ADMIN_PASSWORD=$(openssl rand -hex 24) --from-literal=CLIENT_SECRET=$(openssl rand -hex 24)

kubectl -n tampere-site create configmap tampere-db-init --from-file=deploy/local/init-databases.sh --from-file=deploy/db/001_init.sql
kubectl -n tampere-site create configmap tampere-realm --from-file=deploy/keycloak/tampere-realm.json
```

Why `APP_DB_PASSWORD` is used twice: the same password must be in the database secret (PostgreSQL
creates the user `tampere` with it) and in the website's `DATABASE_URL`.

What each secret holds:

| Secret | Keys | Used by |
|---|---|---|
| `tampere-db` | `POSTGRES_PASSWORD`, `APP_DB_PASSWORD`, `KEYCLOAK_DB_PASSWORD` | PostgreSQL, Keycloak, backup |
| `tampere-site` | `DATABASE_URL`, `SESSION_SECRET` | website |
| `tampere-keycloak` | `ADMIN_PASSWORD`, `CLIENT_SECRET` | Keycloak, website |
| `ghcr-pull` | GitHub login for pulling the image | website |

**Important:** the database init script and schema (`tampere-db-init`) run only on the **first**
start of PostgreSQL, when its disk is empty. The realm file (`tampere-realm`) is also imported only
once. Changing them later has no effect on a running installation.

### 4.2 Pull secret for the private image (Server)

The server needs its own GitHub token to download the image. Make a **second** classic token at
https://github.com/settings/tokens/new with **only read:packages**. That way the server can read
but never change the image.

```bash
# Server
read -s -p "Token: " GHCR_TOKEN; echo
kubectl -n tampere-site create secret docker-registry ghcr-pull --docker-server=ghcr.io --docker-username=asachanxxx --docker-password="$GHCR_TOKEN"
unset GHCR_TOKEN
```

`read -s` hides what you paste and keeps the token out of the shell history.

Check it without showing it (prints the first 4 characters and the length):

```bash
# Server
kubectl -n tampere-site get secret ghcr-pull -o jsonpath='{.data.\.dockerconfigjson}' | base64 -d | grep -o '"password":"[^"]*"' | cut -d'"' -f4 | awk '{print substr($0,1,4), length($0)}'
```

Expected: `ghp_ 40`.

### 4.3 Start everything (Server)

```bash
# Server, in ~/tampere-site
kubectl apply -f deploy/k8s/
kubectl -n tampere-site get pods,pvc,certificate
```

Run the second command again until:

- pods `postgres-0`, `keycloak-...`, `website-...` are `Running` and `1/1`. Keycloak takes 1-2 minutes.
- PVC `postgres-data` is `Bound`. PVC `postgres-backups` stays `Pending` until the first backup
  runs. That is normal: the disk is only made when a pod first uses it.
- certificate `tampere-site-tls` is `READY True` (can take a minute or two).

Test from anywhere:

```bash
# PC or Server
curl -s -o /dev/null -w "%{http_code}\n" https://www.tamperesrilankans.fi
curl -s -o /dev/null -w "%{http_code}\n" https://auth.tamperesrilankans.fi/realms/tampere/.well-known/openid-configuration
```

Both should print `200`.

### 4.4 Make the Keycloak admin console work through the tunnel (Server, once)

The Keycloak admin console is not public; we reach it through an SSH tunnel at
`http://localhost:8090` (see [5.1](#51-open-the-keycloak-admin-console)). Without this step the
console hangs with "Timeout when waiting for 3rd party check iframe message", because the master
realm thinks it lives at the public address. Tell it its real address once:

```bash
# Server
PW=$(kubectl -n tampere-site get secret tampere-keycloak -o jsonpath='{.data.ADMIN_PASSWORD}' | base64 -d)
kubectl -n tampere-site exec deploy/keycloak -- /opt/keycloak/bin/kcadm.sh config credentials --server http://localhost:8080 --realm master --user admin --password "$PW" --config /tmp/kcadm.config
kubectl -n tampere-site exec deploy/keycloak -- /opt/keycloak/bin/kcadm.sh update realms/master -s 'attributes.frontendUrl=http://localhost:8090' --config /tmp/kcadm.config
unset PW
```

This is stored in the Keycloak database, so it survives restarts.

Now create the first staff member ([section 5](#5-staff-accounts-keycloak)) and sign in at
https://www.tamperesrilankans.fi/auth.

---

## 5. Staff accounts (Keycloak)

Only staff sign in. Visitors never need an account. There is no self sign-up: an admin creates
each staff account. Only someone with server access **and** the Keycloak admin password can
manage staff.

Roles (Keycloak *realm* roles):

| Role | Can do |
|---|---|
| `admin` | Everything, including creating and editing events |
| `moderator` | Tickets, payments and check-in |
| `organizer` | Tickets, payments and check-in |

A user without one of these roles cannot use the staff pages.

### 5.1 Open the Keycloak admin console

1. **PC, window 1**: open the tunnel and leave this window open.

   ```bash
   # PC, window 1
   ssh -L 8090:localhost:8090 operiq-test
   ```

   Then, inside that SSH session:

   ```bash
   # Server (inside window 1)
   kubectl -n tampere-site port-forward svc/keycloak 8090:8080
   ```

   Why two hops: `port-forward` brings Keycloak to port 8090 on the server; `ssh -L` brings the
   server's port 8090 to your PC.

2. **PC, window 2**: get the admin password.

   ```bash
   # PC, window 2
   ssh operiq-test
   ```

   ```bash
   # Server (inside window 2)
   kubectl -n tampere-site get secret tampere-keycloak -o jsonpath='{.data.ADMIN_PASSWORD}' | base64 -d; echo
   ```

3. In the browser on your PC open http://localhost:8090/admin and sign in as `admin` with that password.
4. Top left, switch the realm from `master` to **tampere** (shown as
   "Sri Lankan Association in Tampere - Staff").

When done, press Ctrl+C in window 1 and close both windows.

### 5.2 Add a staff member

1. **Users > Add user**. Fill in username, email, first name, last name. Turn **Email verified** on.
   Click **Create**.
2. Tab **Credentials > Set password**. At least 12 characters and not the username.
   Leave **Temporary** ON: they must choose their own password at the first sign-in.
3. Tab **Role mapping > Assign role**. In the drop-down at the top choose **Realm roles**
   (not client roles). Tick `admin`, `moderator` or `organizer`. Click **Assign**.
4. Send them the address https://www.tamperesrilankans.fi/auth and the temporary password
   (by a different channel than the username, if possible).

### 5.3 Remove access

Open the user and either turn off **Enabled**, or on **Role mapping** unassign the role.
It takes effect within 5 minutes (the website re-checks roles every 5 minutes).

---

## 6. Events

Signed in as `admin`: **Admin > Events > Add event**. Fill in title, date, start and end time,
place, ticket prices (adult / child), bank name, IBAN, account holder, the payment reference
format (use `{ticket_number}` in it) and the days allowed to pay.

Event status:

| Status | Meaning |
|---|---|
| Upcoming | Create the event like this first and check it |
| Ongoing | Registration is open |
| Ticket Closed | No new registrations |
| Archive | Hidden |

**Not decided yet? Use "to be confirmed".** In the event form (Add event, or the event's
**Edit details** tab):

| Tick / leave empty | The public site shows |
|---|---|
| **Date not fixed yet** (pick only the month) | "May 2027 · date to be confirmed"; cards "May 2027 · TBC" |
| **Time not fixed yet** (also automatic when the date is not fixed) | Time: "To be confirmed" |
| **Price not fixed yet** | Cards: "Price to be confirmed"; payment messages say the amount is "to be confirmed" |
| Place left empty | Location: "To be confirmed" |

Untick and fill in the real value when it is known, then **Save changes**. Do not send payment
messages while the price is not fixed.

Times are entered and shown in Finnish time (Europe/Helsinki). The form uses the computer's own
time zone, so enter times on a computer set to Finnish time.

**Registration form.** Each event has a **Registration form** dropdown in the event form. New
events get **Default**: name, email, WhatsApp, the tick box "I moved to Finland in June 2025 or later",
spouse, children and data consent. Answers without their own database column (like the
"moved to Finland" tick box) are "extra answers"; they show under each person in the event's
**Attendees** tab ("Moved to Finland June 2025 or later: Yes/No"). Registrations made before a question
existed do not show it.

A new form design is added in code, not in the admin pages: copy `event-ui/src/forms/default/`,
change it, and add it to `event-ui/src/forms/registry.ts` and `components.ts` (see
`event-ui/src/forms/README.md`). After the next deploy it appears in the dropdown.

### 6.1 Images

Signed in as `admin`: **Admin > Images > Upload images**. JPG, PNG or WebP, at most 5 MB each.
Each image gets a random name; **Copy address** gives the full public address
(`https://www.tamperesrilankans.fi/uploads/<name>.jpg`) to paste where the image is needed.
Anyone can open that address; only admins can upload, list or delete. **Delete** asks first and
cannot be undone; browsers that already loaded the image may keep showing it from their cache.

The files are on the disk `website-uploads` (1Gi), mounted at `/app/uploads` in the website pod
(`UPLOAD_DIR`). They are **not** in the nightly backup (8.1); copy them off by hand (cheat sheet,
"Images"). Locally they go to `event-ui/uploads/` (ignored by git).

---

## 7. Deploy a new version

1. **PC**: build and push with a new number (never reuse a number).

   ```bash
   # PC, in the repo root
   docker build -f deploy/Dockerfile.production -t ghcr.io/asachanxxx/tampere-site:9 .
   docker push ghcr.io/asachanxxx/tampere-site:9
   ```

2. **PC**: in `deploy/k8s/30-website.yaml` change `image: ghcr.io/asachanxxx/tampere-site:8` to `:9`.
   Commit and push to `feat/postgres-keycloak`.

3. **Server**:

   ```bash
   # Server
   cd ~/tampere-site && git pull && kubectl apply -f deploy/k8s/30-website.yaml && kubectl -n tampere-site rollout status deploy/website
   ```

The old version is stopped before the new one starts (the uploads disk can only be used by one
pod), so the site is down for a few seconds. To go back, put the old number in
`30-website.yaml` and repeat step 3.

Changes to the database schema (`deploy/db/`) are **not** applied by this. The schema only runs on
an empty database (see 4.1); a schema change on a live installation must be applied by hand with
the database shell (cheat sheet).

Database updates so far (run each once on a live installation, before deploying the version that
needs it; each is safe to run again and keeps all data):

| File | Adds |
|---|---|
| `deploy/db/002_event_tbc.sql` | event date/time "to be confirmed" |
| `deploy/db/003_registration_forms.sql` | registration form design per event, extra answers |

```bash
# Server, in ~/tampere-site after git pull
kubectl -n tampere-site exec -i statefulset/postgres -- psql -U postgres -d tampere -v ON_ERROR_STOP=1 < deploy/db/003_registration_forms.sql
```

If `kubectl apply` complains about `rollingUpdate` (only when an old Deployment is switched to
the `Recreate` strategy), remove the old setting and apply again:

```bash
# Server
kubectl -n tampere-site patch deploy website --type=json -p '[{"op":"remove","path":"/spec/strategy/rollingUpdate"}]'
```

### 7.1 History

Website images (`ghcr.io/asachanxxx/tampere-site:<N>`):

| N | Contents |
|---|---|
| 1 | First version on the server (PostgreSQL + Keycloak instead of Supabase) |
| 2 | Admin: add and edit events with prices and payment details |
| 3 | New design of the public site and app shell |
| 4 | Home image: dancers with both flags (built, not deployed alone; included in 5) |
| 5 | About page image (Tammerkoski); date/time "to be confirmed"; times in Finnish time; Admin > Images uploads; registration form designs per event |
| 6 | "Our mission" image on the home page; "moved to Finland in 2025 or later" tick box; price "to be confirmed"; Events section above About on the home page |
| 7 | Default registration form: "I moved to Finland in June 2025 or later" |
| 8 | Admin: My Tickets tab in Event Mgmt; confirm before Send Payment Details and stage changes |

Database updates run on the live server:

| File | Run on |
|---|---|
| `deploy/db/002_event_tbc.sql` | 2026-12-02 (before image 5) |
| `deploy/db/003_registration_forms.sql` | 2026-12-02 (before image 5) |

When you run a new database update or deploy a new image, add a line here.

---

## 8. Backups and restore

### 8.1 What is backed up

The CronJob `postgres-backup` runs every day at 03:00 (server time). It runs `pg_dump` for the
databases `tampere` and `keycloak` and writes `tampere-YYYY-MM-DD.dump` and
`keycloak-YYYY-MM-DD.dump` to the disk `postgres-backups`. Files older than 14 days are deleted.

Images uploaded on **Admin > Images** (disk `website-uploads`) are **not** backed up (6.1).

The backups are on the **same server** as the data. If the server or namespace is lost, they are
lost too. Copy them to your PC regularly (8.3).

### 8.2 Run a backup now (Server)

```bash
# Server
kubectl -n tampere-site create job backup-now-$(date +%s) --from=cronjob/postgres-backup
kubectl -n tampere-site get jobs
```

The job is `Complete` after a few seconds. See what it wrote:

```bash
# Server
kubectl -n tampere-site logs job/<job-name-from-get-jobs>
```

### 8.3 Copy backups to your PC

> **Not yet tested.** The commands below follow the yaml files but have not been run on the
> server yet. Check the result (file sizes) the first time.

The backup disk is not reachable directly, so we start a small temporary pod that mounts it,
copy the files out, and delete the pod. (The disk is ReadWriteOnce; on this single-node k3s a
second pod on the same node can still mount it.)

1. **Server**: start the helper pod and copy the files to `~/tampere-backups`.

   ```bash
   # Server
   kubectl -n tampere-site run backup-copy --image=busybox:1.36 --restart=Never --overrides='{"spec":{"containers":[{"name":"backup-copy","image":"busybox:1.36","command":["sleep","3600"],"volumeMounts":[{"name":"backups","mountPath":"/backups"}]}],"volumes":[{"name":"backups","persistentVolumeClaim":{"claimName":"postgres-backups"}}]}}'
   kubectl -n tampere-site wait --for=condition=Ready pod/backup-copy --timeout=120s
   kubectl -n tampere-site exec backup-copy -- ls -lh /backups
   mkdir -p ~/tampere-backups
   kubectl -n tampere-site cp backup-copy:/backups ~/tampere-backups
   ls -lh ~/tampere-backups
   kubectl -n tampere-site delete pod backup-copy
   ```

   The pod sleeps for at most one hour, so a forgotten pod stops by itself (delete it anyway).

2. **PC**: download them.

   ```bash
   # PC, in a folder where you keep backups
   scp 'operiq-test:~/tampere-backups/*' .
   ```

The dumps contain personal data of the people who registered and the staff accounts. Keep them
somewhere private and delete old ones.

### 8.4 Restore

> **Not yet tested.** Practise on a copy before you need it for real.

A restore replaces the current data with the data in the dump. Take a fresh backup first (8.2).

1. **PC**: upload the dump(s) you want to restore.

   ```bash
   # PC
   scp tampere-2026-12-01.dump keycloak-2026-12-01.dump operiq-test:~/
   ```

2. **Server**: stop the website and Keycloak so nothing writes during the restore.

   ```bash
   # Server
   kubectl -n tampere-site scale deploy/website deploy/keycloak --replicas=0
   ```

3. **Server**: copy the dumps into the PostgreSQL pod and restore. `--clean --if-exists` first
   drops what is there, then recreates it from the dump.

   ```bash
   # Server
   kubectl -n tampere-site cp ~/tampere-2026-12-01.dump postgres-0:/tmp/tampere.dump
   kubectl -n tampere-site cp ~/keycloak-2026-12-01.dump postgres-0:/tmp/keycloak.dump
   kubectl -n tampere-site exec postgres-0 -- pg_restore -U postgres -d tampere --clean --if-exists /tmp/tampere.dump
   kubectl -n tampere-site exec postgres-0 -- pg_restore -U postgres -d keycloak --clean --if-exists /tmp/keycloak.dump
   kubectl -n tampere-site exec postgres-0 -- rm /tmp/tampere.dump /tmp/keycloak.dump
   ```

   A few warnings can appear; errors that stop the restore cannot. Restore only `tampere` if the
   staff accounts are fine.

4. **Server**: start them again.

   ```bash
   # Server
   kubectl -n tampere-site scale deploy/website deploy/keycloak --replicas=1
   kubectl -n tampere-site rollout status deploy/keycloak
   kubectl -n tampere-site rollout status deploy/website
   ```

Staff who were signed in may have to sign in again.

---

## 9. Move to a real domain

No image rebuild is needed: all addresses are run-time settings.

1. Point the new names (for example `www.example.fi` and `auth.example.fi`) to `37.27.151.74`
   with DNS A records. Do **not** use any `toimora.com` name.
2. **PC**: replace the host names in these files, commit and push:

   | File | What to change |
   |---|---|
   | `deploy/k8s/20-keycloak.yaml` | `KC_HOSTNAME`, `TAMPERE_APP_URL` |
   | `deploy/k8s/30-website.yaml` | `APP_URL`, `KEYCLOAK_ISSUER` (keep `/realms/tampere` at the end) |
   | `deploy/k8s/40-ingress.yaml` | both host names under `tls.hosts` and both `rules.host` |

3. **Keycloak admin console** ([5.1](#51-open-the-keycloak-admin-console)), realm **tampere**,
   **Clients > tampere-site**:
   - Valid redirect URIs: `<APP_URL>/api/auth/callback`
   - Valid post logout redirect URIs: `<APP_URL>/`

   Why: the realm file is only imported on the first start, so changing `TAMPERE_APP_URL` alone
   does not update the existing client.
4. **Server**:

   ```bash
   # Server
   cd ~/tampere-site && git pull && kubectl apply -f deploy/k8s/
   kubectl -n tampere-site delete secret tampere-site-tls && kubectl apply -f deploy/k8s/40-ingress.yaml
   kubectl -n tampere-site get certificate
   ```

   Wait until the certificate is `READY True`, then test sign-in.

---

## 10. Remove everything after the event

1. Take a backup and copy it to your PC (8.2 and 8.3). Check the files on your PC.
2. **Server**: delete the namespace. **This deletes all data, including the backups on the server.**

   ```bash
   # Server
   kubectl delete namespace tampere-site
   rm -rf ~/tampere-site ~/tampere-backups
   ```

3. Optional: delete the package `tampere-site` on GitHub (your profile > Packages > tampere-site >
   Package settings > Delete) and revoke both GitHub tokens at https://github.com/settings/tokens.
   On the PC: `docker logout ghcr.io`.

---

## 11. Troubleshooting

First look at the pods and the logs:

```bash
# Server
kubectl -n tampere-site get pods,pvc,certificate
kubectl -n tampere-site logs deploy/website --tail=50
kubectl -n tampere-site logs deploy/keycloak --tail=50
kubectl -n tampere-site describe pod -l app=website
```

**Website pod: `CreateContainerConfigError`, "image has non-numeric user (node), cannot verify
user is non-root".**
Kubernetes cannot check that the user name `node` is not root. Fixed by `runAsUser: 1000` in
`30-website.yaml` (already there). If it comes back, check that line.

**Website pod: `ImagePullBackOff` / `ErrImagePull`.**
The image tag does not exist, or the pull secret is wrong or its token expired. Check the tag in
`30-website.yaml` and the pull secret (4.2). To replace the pull secret:
`kubectl -n tampere-site delete secret ghcr-pull`, then repeat 4.2 and
`kubectl -n tampere-site rollout restart deploy/website`.

**Staff sign-in page says "Sign-in is not available right now", website logs show
`UNABLE_TO_GET_ISSUER_CERT_LOCALLY`.**
The website does not trust the certificate of the Keycloak address. That happens with a Let's
Encrypt **staging** certificate. `40-ingress.yaml` uses `letsencrypt-prod`; make sure it does, then
get a new certificate:

```bash
# Server
kubectl -n tampere-site delete secret tampere-site-tls && kubectl apply -f deploy/k8s/40-ingress.yaml
kubectl -n tampere-site get certificate
```

Wait for `READY True`. Then `kubectl -n tampere-site rollout restart deploy/website`.
(Let's Encrypt allows only a few production certificates per week for the same names, so do not
repeat this in a loop.)

**`curl https://auth.tamperesrilankans.fi/realms/tampere` gives 404.**
Expected. Only paths under `/realms/tampere/` and `/resources/` are public. Test with:

```bash
curl -sk -o /dev/null -w "%{http_code}\n" https://auth.tamperesrilankans.fi/realms/tampere/.well-known/openid-configuration
```

It should print `200`.

**Keycloak admin console: "Timeout when waiting for 3rd party check iframe message".**
Step 4.4 was not done (or the Keycloak database was reset). Run 4.4.

**Keycloak pod restarts or is `OOMKilled`.**
It ran out of memory (limit 768Mi). Check `free -h` and `kubectl top pods -n tampere-site`.

**A staff member signs in but sees no staff pages.**
They have no realm role, or a client role instead of a realm role. See 5.2 step 3.

**Staff sign-in shows "Invalid parameter: redirect_uri".**
The Keycloak client does not know the website address. In the Keycloak admin console (5.1),
realm **tampere** > **Clients** > `tampere-site`: set **Valid redirect URIs** to
`https://www.tamperesrilankans.fi/*`, **Valid post logout redirect URIs** to
`https://www.tamperesrilankans.fi/*` and **Web origins** to `https://www.tamperesrilankans.fi`,
then **Save**.

**Chrome says "Not secure" but an incognito window shows a valid certificate.**
Chrome remembers an old connection from before the real certificate. Close all Chrome windows
and open it again, or clear the site data (padlock icon > Site settings > Delete data), or open
`chrome://net-internals/#sockets` and press **Flush socket pools**.

**`postgres-backups` disk shows `Pending`.**
Normal until the first backup has run. The disk is created when the backup job first uses it
(daily at 03:00, or run one now, 8.2).

**After a deploy the site still looks old.**
The browser keeps the old page. Press **Ctrl+F5**. Check the running image with
`kubectl -n tampere-site get deploy website -o jsonpath='{.spec.template.spec.containers[0].image}'`.

**I changed the realm file or `001_init.sql` and nothing happened.**
Both are used only on the first start with an empty database. Make the change in the Keycloak
admin console, or in the database shell, instead.

---

## 12. Local development

On your PC, with Docker running:

```bash
# PC, in the repo root
node deploy/local/setup.mjs
cd event-ui && npx next dev -p 3001 -H localhost
```

`setup.mjs` makes local passwords once (in `deploy/local/.env`, ignored by git), starts PostgreSQL
and Keycloak in Docker, adds test staff and a sample event, and writes `event-ui/.env.local`.
It is safe to run again.

- Website: http://localhost:3001
- Keycloak: http://localhost:8082 (user `admin`, password `KEYCLOAK_ADMIN_PASSWORD` in `deploy/local/.env`)
- Test staff: `test-admin`, `test-moderator`, `test-organizer` (and `test-norole`, no role), password
  `TEST_STAFF_PASSWORD` in `deploy/local/.env`

Stop: `docker compose -f deploy/local/docker-compose.yml stop`. The website settings are listed in
`event-ui/.env.example`.

---

## 13. How staff login works

- The website signs staff in with Keycloak (OpenID Connect, authorization code with PKCE),
  client `tampere-site`.
- After login the website keeps a server-side session in the PostgreSQL table `staff_sessions`.
  The browser only gets a random session id in a cookie; the Keycloak tokens stay on the server,
  encrypted with `SESSION_SECRET`.
- The role comes from the Keycloak realm roles (`admin`, `moderator`, `organizer`).
- Every 5 minutes the website asks Keycloak again, so a disabled user or removed role takes
  effect within 5 minutes.
- A session lasts at most 12 hours.
