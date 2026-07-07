#!/bin/bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOGROTATE_SOURCE="$SCRIPT_DIR/logrotate-pm2.conf"
LOGROTATE_TARGET="/etc/logrotate.d/circle-of-friends-plus-pm2"

if [ ! -f "$LOGROTATE_SOURCE" ]; then
    echo "Missing logrotate config: $LOGROTATE_SOURCE" >&2
    exit 1
fi

sudo install -m 644 "$LOGROTATE_SOURCE" "$LOGROTATE_TARGET"
sudo logrotate -d "$LOGROTATE_TARGET" >/dev/null
