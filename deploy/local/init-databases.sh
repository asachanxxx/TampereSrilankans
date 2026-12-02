#!/bin/bash
# Runs once, on the first start of the PostgreSQL container.
set -e

psql -v ON_ERROR_STOP=1 -U postgres -v app_pw="$APP_DB_PASSWORD" -v kc_pw="$KEYCLOAK_DB_PASSWORD" <<'SQL'
CREATE ROLE tampere LOGIN PASSWORD :'app_pw';
CREATE ROLE keycloak LOGIN PASSWORD :'kc_pw';
CREATE DATABASE tampere OWNER tampere;
CREATE DATABASE keycloak OWNER keycloak;
REVOKE CONNECT ON DATABASE tampere FROM PUBLIC;
REVOKE CONNECT ON DATABASE keycloak FROM PUBLIC;
SQL

for f in /schema/*.sql; do
  psql -v ON_ERROR_STOP=1 -U postgres -d tampere -c 'SET ROLE tampere' -f "$f"
done
