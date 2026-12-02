# Cheat sheet

Short commands. Full explanations: [DEPLOYMENT.md](DEPLOYMENT.md).

**Server** = run after `ssh operiq-test` (user `ops`), in `~/tampere-site`. **PC** = your own computer.
Never touch namespace `operiq` or `/opt/operiq`.

## Status and health (Server)

```bash
kubectl -n tampere-site get pods,pvc,certificate
kubectl -n tampere-site get events --sort-by=.lastTimestamp | tail -20
curl -s -o /dev/null -w "%{http_code}\n" https://www.tamperesrilankans.fi
curl -s -o /dev/null -w "%{http_code}\n" https://auth.tamperesrilankans.fi/realms/tampere/.well-known/openid-configuration
```

Both curls should print `200`. (`/realms/tampere` without the rest gives 404 on purpose.)

## Logs (Server)

```bash
kubectl -n tampere-site logs deploy/website --tail=50
kubectl -n tampere-site logs deploy/keycloak --tail=50
kubectl -n tampere-site logs postgres-0 --tail=50
kubectl -n tampere-site logs deploy/website -f          # follow live, Ctrl+C to stop
```

## Restart a part (Server)

```bash
kubectl -n tampere-site rollout restart deploy/website
kubectl -n tampere-site rollout restart deploy/keycloak
kubectl -n tampere-site rollout restart statefulset/postgres
```

## Deploy a new version

```bash
# PC, repo root (use the next number, current is 6; history in DEPLOYMENT.md 7.1)
docker build -f deploy/Dockerfile.production -t ghcr.io/asachanxxx/tampere-site:7 .
docker push ghcr.io/asachanxxx/tampere-site:7
# PC: change the tag in deploy/k8s/30-website.yaml, commit, push
```

Run any new `deploy/db/00X_*.sql` **before** the server step (see "Database updates").

```bash
# Server
cd ~/tampere-site && git pull && kubectl apply -f deploy/k8s/30-website.yaml && kubectl -n tampere-site rollout status deploy/website
```

PC login to GitHub packages (once): `docker login ghcr.io -u asachanxxx`, paste the write:packages token at `Password:`.

Site looks old after a deploy: **Ctrl+F5**. Running image:
`kubectl -n tampere-site get deploy website -o jsonpath='{.spec.template.spec.containers[0].image}'`

## Events: "to be confirmed" and forms (Admin > event > Edit details)

- Tick **Date not fixed yet** (month only), **Time not fixed yet**, **Price not fixed yet**; empty place = "To be confirmed".
- **Registration form** dropdown: Default (includes "I moved to Finland in June 2025 or later"). Extra answers show in the Attendees tab.
- New form design = code change in `event-ui/src/forms/` (README there), then deploy.

## Open the Keycloak admin console

```bash
# PC, window 1 (leave open)
ssh -L 8090:localhost:8090 operiq-test
# then inside it
kubectl -n tampere-site port-forward svc/keycloak 8090:8080
```

Browser: http://localhost:8090/admin, user `admin`, then switch realm (top left) to **tampere**.

## Read the Keycloak admin password (Server, window 2)

```bash
kubectl -n tampere-site get secret tampere-keycloak -o jsonpath='{.data.ADMIN_PASSWORD}' | base64 -d; echo
```

## Add staff (Keycloak admin, realm tampere)

1. Users > Add user: username, email, first/last name, Email verified ON > Create.
2. Credentials > Set password: 12+ characters, not the username, Temporary ON.
3. Role mapping > Assign role > drop-down **Realm roles** > tick `admin` / `moderator` / `organizer` > Assign.

`admin` = everything incl. events. `moderator`, `organizer` = tickets, payments, check-in.
Remove access: turn off Enabled or unassign the role (works within 5 minutes).
Staff sign in at https://www.tamperesrilankans.fi/auth.

## Backups (Server)

```bash
kubectl -n tampere-site create job backup-now-$(date +%s) --from=cronjob/postgres-backup   # run now
kubectl -n tampere-site get jobs                                                            # list runs
kubectl -n tampere-site logs job/<job-name>                                                 # files in the backup disk
```

Copy off the server (not yet tested):

```bash
# Server
kubectl -n tampere-site run backup-copy --image=busybox:1.36 --restart=Never --overrides='{"spec":{"containers":[{"name":"backup-copy","image":"busybox:1.36","command":["sleep","3600"],"volumeMounts":[{"name":"backups","mountPath":"/backups"}]}],"volumes":[{"name":"backups","persistentVolumeClaim":{"claimName":"postgres-backups"}}]}}'
kubectl -n tampere-site wait --for=condition=Ready pod/backup-copy --timeout=120s
mkdir -p ~/tampere-backups && kubectl -n tampere-site cp backup-copy:/backups ~/tampere-backups && ls -lh ~/tampere-backups
kubectl -n tampere-site delete pod backup-copy
```

```bash
# PC
scp 'operiq-test:~/tampere-backups/*' .
```

Restore: see DEPLOYMENT.md section 8.4.

## Images

Upload: sign in as `admin`, **Admin > Images > Upload images** (JPG, PNG, WebP, max 5 MB), then
**Copy address**. Files live on the disk `website-uploads`, at `/app/uploads` in the website pod.
They are **not** in the nightly backup. Copy them off (Server, not yet tested):

```bash
kubectl -n tampere-site exec deploy/website -- ls -l /app/uploads                     # list
mkdir -p ~/tampere-uploads && kubectl -n tampere-site cp "$(kubectl -n tampere-site get pod -l app=website -o jsonpath='{.items[0].metadata.name}')":/app/uploads ~/tampere-uploads
```

## Memory and disk (Server)

```bash
free -h
df -h /
kubectl top nodes
kubectl top pods -n tampere-site
```

## Certificate (Server)

```bash
kubectl -n tampere-site get certificate                                                                    # READY should be True
kubectl -n tampere-site delete secret tampere-site-tls && kubectl apply -f deploy/k8s/40-ingress.yaml      # get a new one
```

## Database shell (Server)

```bash
kubectl -n tampere-site exec -it postgres-0 -- psql -U postgres -d tampere
```

Type `\q` to leave. Be careful: changes are immediate and there is no undo.

## Database updates (Server)

Run a new `deploy/db/00X_*.sql` file once (002 = event TBC, 003 = registration forms); safe to run again:

```bash
cd ~/tampere-site && git pull
kubectl -n tampere-site exec -i statefulset/postgres -- psql -U postgres -d tampere -v ON_ERROR_STOP=1 < deploy/db/003_registration_forms.sql
```

## Remove everything (Server)

Take a backup and copy it to your PC first. This deletes all data:

```bash
kubectl delete namespace tampere-site
```

## Local development (PC)

```bash
node deploy/local/setup.mjs
cd event-ui && npx next dev -p 3001 -H localhost
```

Site http://localhost:3001, Keycloak http://localhost:8082. Passwords in `deploy/local/.env`.
