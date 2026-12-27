#!/usr/bin/env bash
# Dumps the database into one encrypted file (docs/operations/backup-and-restore.md).
#
#   DIRECT_DATABASE_URL=... BACKUP_PUBLIC_KEY=... ops/backup.sh <folder>
#
# Only the holder of the private key can read it: a backup holds everybody's personal data.
set -euo pipefail
folder=${1:?Say which folder to write to}
: "${DIRECT_DATABASE_URL:?}" "${BACKUP_PUBLIC_KEY:?}"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
name="ieee-lu-cs-$(date -u +%Y-%m-%dT%H%MZ).dump"

pg_dump --format=custom --no-owner --no-privileges \
  --file="$work/$name" "$DIRECT_DATABASE_URL"
# A dump that cannot be listed cannot be restored either.
pg_restore --list "$work/$name" | grep 'TABLE DATA public members' > /dev/null

printf '%s\n' "$BACKUP_PUBLIC_KEY" > "$work/key.asc"
mkdir -p "$folder"
gpg --batch --quiet --homedir "$work" --trust-model always \
  --recipient-file "$work/key.asc" \
  --output "$folder/$name.gpg" --encrypt "$work/$name"
echo "$folder/$name.gpg"
