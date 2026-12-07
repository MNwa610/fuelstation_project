#!/bin/sh
set -eu
: "${DEPLOY_KEY:?}" "${DEPLOY_KNOWN_HOSTS:?}"
case "$DEPLOY_USER" in ""|*[!a-zA-Z0-9_-]*|-*) exit 2 ;; esac
case "$DEPLOY_HOST" in ""|*[!a-zA-Z0-9.-]*|-*) exit 2 ;; esac
case "$GITHUB_SHA" in ""|*[!a-f0-9]*) exit 2 ;; esac

credentials=$(mktemp -d)
trap 'rm -rf "$credentials"' EXIT
chmod 700 "$credentials"
umask 077
printf '%s\n' "$DEPLOY_KEY" > "$credentials/key"
printf '%s\n' "$DEPLOY_KNOWN_HOSTS" > "$credentials/known_hosts"
ssh -i "$credentials/key" -o IdentitiesOnly=yes -o BatchMode=yes \
  -o StrictHostKeyChecking=yes -o UserKnownHostsFile="$credentials/known_hosts" \
  "$DEPLOY_USER@$DEPLOY_HOST" "
    set -eu
    base=\$HOME/fuelstation
    release=\$base/releases/$GITHUB_SHA
    mkdir -p \"\$release\"
    tar -xzf - -C \"\$release\"
    cd \"\$release\"
    FUELSTATION_CONFIG_DIR=\"\$base\" sh scripts/deploy.sh
  " < fuelstation.tar.gz
