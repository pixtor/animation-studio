#!/bin/sh
# Runs only on a fresh PostgreSQL data volume.
(
  set -eu
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
\set password `cat /run/db-key/password`
CREATE ROLE studio LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD :'password';
ALTER DATABASE studio OWNER TO studio;
SQL
)
