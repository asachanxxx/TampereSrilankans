# Kubernetes files for the test server (k3s)

The full step-by-step guide is in [docs/DEPLOYMENT.md](../../docs/DEPLOYMENT.md);
short commands are in [docs/CHEATSHEET.md](../../docs/CHEATSHEET.md).

Everything runs in its own namespace `tampere-site`. OperIQ's namespace `operiq` and its files
under `/opt/operiq` are never touched. Secrets are never stored in these files; they are created
on the server with `kubectl create secret` (DEPLOYMENT.md section 4).

- Website: https://www.tamperesrilankans.fi (image `ghcr.io/asachanxxx/tampere-site:<N>`, tag in `30-website.yaml`)
- Staff login (Keycloak): https://auth.tamperesrilankans.fi (admin console only through an SSH tunnel)
- Certificate: Let's Encrypt `letsencrypt-prod`
- Memory limits: website 512Mi, Keycloak 768Mi, PostgreSQL 512Mi, backup job 256Mi
- Backups: daily at 03:00, both databases, kept 14 days on the disk `postgres-backups`
- Uploaded images (Admin > Images): disk `website-uploads` (1Gi), **not** backed up

| File | Contents |
|---|---|
| `00-namespace.yaml` | Namespace `tampere-site` |
| `10-postgres.yaml` | PostgreSQL, databases `tampere` and `keycloak` |
| `20-keycloak.yaml` | Keycloak, imports realm `tampere` on first start |
| `30-website.yaml` | The website |
| `40-ingress.yaml` | Public addresses and certificate |
| `50-network-policy.yaml` | Who may talk to whom inside the cluster |
| `60-backup.yaml` | Nightly backup |

Apply all (on the server, in `~/tampere-site`, after the secrets exist):

```bash
kubectl apply -f deploy/k8s/
```

Deleting the namespace deletes all data, including the backups on the server.
