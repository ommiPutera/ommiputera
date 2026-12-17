#!/usr/bin/env bash
# Runs as root from /etc/cron.d/core-env-names. For each app's .env it writes /srv/status/<app>-env.txt:
# one line per variable, "NAME 1" when it has a value and "NAME 0" when empty. Values never leave the .env.
set -euo pipefail
out=/srv/status
for f in /srv/*/app/.env /srv/*/.env; do
  [ -f "$f" ] || continue
  app=$(basename "${f%/.env}"); [ "$app" = app ] && app=$(basename "$(dirname "$(dirname "$f")")")
  tmp=$(mktemp "$out/.env.XXXXXX")
  sed -nE 's/^[[:space:]]*(export[[:space:]]+)?([A-Za-z_][A-Za-z0-9_]*)=(.*)$/\2 \3/p' "$f" | while read -r name value; do
    value=${value%\"}; value=${value#\"}; value=${value%\'}; value=${value#\'}
    if [ -n "$value" ]; then echo "$name 1"; else echo "$name 0"; fi
  done > "$tmp"
  chmod 644 "$tmp" && mv "$tmp" "$out/$app-env.txt"
done
