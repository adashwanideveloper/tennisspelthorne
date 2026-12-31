#!/bin/bash
# After uploading a new version of the backend folder, or after a change in .env:
#   sudo bash /var/www/spelthorne/deploy/update.sh
set -euo pipefail
NAME=spelthorne
PHP=8.6
APP=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
[ "$(id -u)" = 0 ] || { echo 'Run this with sudo.'; exit 1; }
as_app() { sudo -u "$NAME" -H env -C "$APP" "$@"; }

chown -R "$NAME:$NAME" "$APP"
chmod 600 "$APP/.env"
# Saved settings of the old version would get in the way.
rm -f "$APP"/bootstrap/cache/*.php
as_app composer install --no-dev --optimize-autoloader --no-interaction --no-progress
as_app "php$PHP" artisan backup:make
as_app "php$PHP" artisan down --retry=30
trap 'as_app "php$PHP" artisan up' EXIT
as_app "php$PHP" artisan migrate --force
as_app "php$PHP" artisan optimize
systemctl reload "php$PHP-fpm"
trap - EXIT
as_app "php$PHP" artisan up
as_app "php$PHP" artisan club:check || true
