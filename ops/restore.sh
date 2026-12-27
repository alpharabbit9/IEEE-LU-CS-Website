#!/usr/bin/env bash
# Restores a decrypted dump into an EMPTY database and shows what arrived
# (docs/operations/backup-and-restore.md).
#
#   TARGET_DATABASE_URL=... ops/restore.sh backup.dump
set -euo pipefail
dump=${1:?Say which dump to restore}
: "${TARGET_DATABASE_URL:?}"
ask() { psql "$TARGET_DATABASE_URL" -v ON_ERROR_STOP=1 -Atc "$1"; }

tables=$(ask "select count(*) from pg_tables where schemaname = 'public'")
if [ "$tables" != 0 ]; then
  echo "The target already has $tables tables. Restore into a new, empty database." >&2
  exit 1
fi

pg_restore --no-owner --no-privileges --exit-on-error --single-transaction \
  --dbname="$TARGET_DATABASE_URL" "$dump"

echo 'Rows per table:'
ask "select table_name || ': ' || (xpath('/row/n/text()', query_to_xml(
       format('select count(*) as n from public.%I', table_name), false, true, '')))[1]
     from information_schema.tables
     where table_schema = 'public' and table_type = 'BASE TABLE'
     order by table_name"
echo "Last migration: $(ask 'select migration_name from _prisma_migrations order by finished_at desc limit 1')"
echo "Newest change:  $(ask 'select max(created_at) from audit_logs')"
