#!/bin/bash
# Runs on the VPS as root, as the forced command of the GitHub deploy key (see .github/workflows/ci.yml).
# Reads `git archive` of this repo on stdin, installs it for the site and core, and puts an app back on its
# previous release if the new one does not answer its health check.
# Install: sudo install -m 755 -o root -g root deploy/vps-deploy.sh /usr/local/bin/ommiputera-deploy
set -euo pipefail

# Keep this run's output for core (Apps → detail → Log deploy); GitHub still gets it on stdout.
exec > >(tee /srv/status/ommiputera-deploy.txt) 2>&1
echo "mulai $(TZ=Asia/Jakarta date '+%Y-%m-%d %H:%M:%S %Z')"

tmp=$(mktemp -d)
trap 'code=$?; rm -rf "$tmp"; echo "selesai $(TZ=Asia/Jakarta date "+%Y-%m-%d %H:%M:%S %Z") kode $code"' EXIT
head -c 100000000 > "$tmp/repo.tar" # the repo is a few MB; refuse to fill the disk
tar -tf "$tmp/repo.tar" apps/site/package.json apps/core/package.json > /dev/null

port() { grep -m1 '^PORT=' "/srv/$1/.env" | cut -d= -f2; }

healthy() {
  for _ in 1 2 3 4 5 6 7 8 9 10; do
    sleep 2
    [ "$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$(port "$1")$2")" = 200 ] && return 0
  done
  return 1
}

deploy() { # app user (= /srv folder and systemd unit), workspace, health path
  local app=$1 ws=$2 health=$3 dir=/srv/$1
  echo "== $app"
  rm -rf "$dir/app.new" "$dir/app.old"
  sudo -u "$app" mkdir "$dir/app.new"
  sudo -u "$app" tar -x -C "$dir/app.new" < "$tmp/repo.tar"
  sudo -u "$app" bash -c "cd '$dir/app.new' && npm ci --omit=dev -w '$ws' --no-audit --no-fund --loglevel=error"
  install -m 600 -o "$app" -g "$app" "$dir/.env" "$dir/app.new/$ws/.env"
  mv "$dir/app" "$dir/app.old" && mv "$dir/app.new" "$dir/app"
  systemctl restart "$app"
  if healthy "$app" "$health"; then
    rm -rf "$dir/app.old"
    echo "$app ok"
  else
    echo "$app tidak sehat, kembali ke rilis sebelumnya" >&2
    rm -rf "$dir/app.bad" && mv "$dir/app" "$dir/app.bad" && mv "$dir/app.old" "$dir/app"
    systemctl restart "$app"
    return 1
  fi
}

deploy situs apps/site /
deploy core apps/core /health
