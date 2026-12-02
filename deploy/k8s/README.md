# Deploy to the test server (k3s)

Everything runs in its own namespace `tampere-site`. OperIQ's namespace and files are not touched.

- Website: https://tampere.37-27-151-74.sslip.io
- Staff login (Keycloak): https://auth.37-27-151-74.sslip.io
- Memory limits: website 512Mi, Keycloak 768Mi, PostgreSQL 512Mi, backup job 256Mi

## 1. Build and push the image (on your PC)

Needs a GitHub token (classic) with `write:packages`. Keep the package private.

```bash
docker build -f deploy/Dockerfile.production -t ghcr.io/asachanxxx/tampere-site:1 .
echo <TOKEN> | docker login ghcr.io -u asachanxxx --password-stdin
docker push ghcr.io/asachanxxx/tampere-site:1
```

For a new version, use tag `2`, `3`, ... and change the tag in `30-website.yaml`.

## 2. Copy this repo's deploy folder to the server

```bash
git clone https://github.com/asachanxxx/TampereSrilankans.git ~/tampere-site
cd ~/tampere-site && git checkout feat/postgres-keycloak
```

(Not inside /opt/operiq.)

## 3. Namespace, secrets and config (on the server)

Passwords are made on the server and never written to a file.

```bash
kubectl apply -f deploy/k8s/00-namespace.yaml

APP_DB_PASSWORD=$(openssl rand -hex 24)
kubectl -n tampere-site create secret generic tampere-db \
  --from-literal=POSTGRES_PASSWORD=$(openssl rand -hex 24) \
  --from-literal=APP_DB_PASSWORD=$APP_DB_PASSWORD \
  --from-literal=KEYCLOAK_DB_PASSWORD=$(openssl rand -hex 24)

kubectl -n tampere-site create secret generic tampere-site \
  --from-literal=DATABASE_URL=postgresql://tampere:$APP_DB_PASSWORD@postgres:5432/tampere \
  --from-literal=SESSION_SECRET=$(openssl rand -hex 32)
unset APP_DB_PASSWORD

kubectl -n tampere-site create secret generic tampere-keycloak \
  --from-literal=ADMIN_PASSWORD=$(openssl rand -hex 24) \
  --from-literal=CLIENT_SECRET=$(openssl rand -hex 24)

# Pull secret for the private image (token with read:packages only)
kubectl -n tampere-site create secret docker-registry ghcr-pull \
  --docker-server=ghcr.io --docker-username=asachanxxx --docker-password=<READ_TOKEN>

kubectl -n tampere-site create configmap tampere-db-init \
  --from-file=deploy/local/init-databases.sh --from-file=deploy/db/001_init.sql
kubectl -n tampere-site create configmap tampere-realm \
  --from-file=deploy/keycloak/tampere-realm.json
```

## 4. Start everything

```bash
kubectl apply -f deploy/k8s/
kubectl -n tampere-site get pods -w      # wait until all are Running / Ready (Keycloak takes 1-2 min)
kubectl -n tampere-site get certificate  # READY should become True
free -h
```

The first certificate is a *staging* one: the browser warns. That is expected.
When the site works, switch to the real certificate:

```bash
sed -i 's/letsencrypt-staging/letsencrypt-prod/' deploy/k8s/40-ingress.yaml
kubectl -n tampere-site delete secret tampere-site-tls
kubectl apply -f deploy/k8s/40-ingress.yaml
```

## 5. Create staff in Keycloak

The admin console is not public. Open a tunnel from your PC:

```bash
# Terminal 1, on your PC
ssh -L 8090:localhost:8090 operiq-test
# then, in that ssh session
kubectl -n tampere-site port-forward svc/keycloak 8090:8080
```

Admin password:

```bash
kubectl -n tampere-site get secret tampere-keycloak -o jsonpath='{.data.ADMIN_PASSWORD}' | base64 -d; echo
```

Open http://localhost:8090/admin, sign in as `admin`, switch to realm **tampere**, then
Users > Add user (set email, then Credentials > Set password, temporary off) and
Role mapping > Assign role: `admin`, `moderator` or `organizer`.

## 6. Backups

A dump of both databases is made every night at 03:00 and kept 14 days on the server.
Copy them off the server now and then:

```bash
kubectl -n tampere-site create job backup-now --from=cronjob/postgres-backup   # run one now
```

## Remove everything after the event

```bash
kubectl delete namespace tampere-site
```

This deletes the data too. Take a backup first.
