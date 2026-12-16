#!/usr/bin/env bash
# Open Prisma Studio on a product's production database through an SSH tunnel, from Ommi's laptop only.
# Usage: VPS_KEY=<path to the VPS ssh key> deploy/db-studio.sh bunyibos|yangbiasa (product repos sit next to this one)
# The database URL is read from the VPS into this shell and never printed; Studio can read AND write, so take care.
set -euo pipefail

app="${1:-}"
case "$app" in bunyibos | yangbiasa) ;; *) echo "pakai: $0 bunyibos|yangbiasa" >&2; exit 1 ;; esac
repo="$(cd "$(dirname "$0")/../.." && pwd)/$app.id"
port=15432
ssh_vps=(ssh -i "${VPS_KEY:?isi VPS_KEY dengan path kunci SSH VPS}" -o IdentitiesOnly=yes ubuntu@43.173.11.170)

url=$("${ssh_vps[@]}" "sudo grep -E '^DATABASE_URL=' /srv/$app/app/.env" | cut -d= -f2- | tr -d '"' | sed "s#@127.0.0.1:5432/#@127.0.0.1:$port/#")
[[ "$url" == *"@127.0.0.1:$port/"* ]] || { echo "DATABASE_URL $app tidak terbaca" >&2; exit 1; }

# The tunnel lives as long as this script; Ctrl+C closes both.
"${ssh_vps[@]}" -N -L "$port:127.0.0.1:5432" &
tunnel=$!
trap 'kill $tunnel 2>/dev/null' EXIT
sleep 2

cd "$repo"
DATABASE_URL="$url" npx prisma studio
