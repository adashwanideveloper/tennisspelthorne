#!/bin/bash
# Sets up a new server with Ubuntu 24.04 for the platform. It can be run again without harm.
#
#   1. Point the (sub)domain to the server's IP address.
#   2. Upload the backend folder to /var/www/spelthorne, without vendor, .env and database/database.sqlite.
#   3. sudo bash /var/www/spelthorne/deploy/setup-server.sh app.your-domain.com you@your-domain.com
#
# HTTPS=no skips the certificate, for example while the domain does not point here yet.
set -euo pipefail

DOMAIN=${1:-}
EMAIL=${2:-}
NAME=spelthorne
PHP=8.6
APP=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)

[ "$(id -u)" = 0 ] || { echo 'Run this with sudo.'; exit 1; }
[[ "$DOMAIN" =~ ^[a-z0-9.-]+\.[a-z]{2,}$ && "$EMAIL" == *@*.* ]] || { echo 'Usage: sudo bash setup-server.sh DOMAIN EMAIL'; exit 1; }
[[ "$APP" == /home/* || "$APP" == /root/* ]] && { echo "The web server cannot read $APP. Move the folder to /var/www/$NAME."; exit 1; }

say() { printf '\n\033[1m%s\033[0m\n' "$1"; }
as_app() { sudo -u "$NAME" -H env -C "$APP" "$@"; }
export DEBIAN_FRONTEND=noninteractive

# Other websites on this server keep their own firewall rules.
others=$(ls /etc/nginx/sites-enabled /etc/apache2/sites-enabled 2>/dev/null | grep -vE "^(default|000-default.conf|$NAME|)$|:$" || true)

say '1. Programs'
apt-get update -q
apt-get install -yq software-properties-common ca-certificates curl unzip sudo cron
apt-cache show "php$PHP-fpm" >/dev/null 2>&1 || { add-apt-repository -y ppa:ondrej/php; apt-get update -q; }
apt-cache show "php$PHP-fpm" >/dev/null 2>&1 || { echo "There is no PHP $PHP for this version of Ubuntu. Use Ubuntu 24.04."; exit 1; }
apt-get install -yq nginx mariadb-server certbot python3-certbot-nginx ufw fail2ban unattended-upgrades \
  "php$PHP-fpm" "php$PHP-cli" "php$PHP-mysql" "php$PHP-sqlite3" "php$PHP-mbstring" "php$PHP-xml" "php$PHP-curl" "php$PHP-zip" "php$PHP-gd" "php$PHP-intl" "php$PHP-bcmath"
if ! command -v composer >/dev/null; then
  curl -fsSL https://getcomposer.org/installer -o /tmp/composer-setup.php
  [ "$(curl -fsSL https://composer.github.io/installer.sig)" = "$(sha384sum /tmp/composer-setup.php | cut -d' ' -f1)" ] || { echo 'The Composer download is damaged. Try again.'; exit 1; }
  "php$PHP" /tmp/composer-setup.php --quiet --install-dir=/usr/local/bin --filename=composer
  rm /tmp/composer-setup.php
fi

say '2. Own user and files'
id "$NAME" >/dev/null 2>&1 || useradd --system --create-home --home-dir "/var/lib/$NAME" --shell /usr/sbin/nologin "$NAME"
mkdir -p "$APP"/storage/{app/private,app/public,backups,exports,framework/{cache/data,sessions,views},logs} "$APP/bootstrap/cache"
chown -R "$NAME:$NAME" "$APP"
# The web server reads only the public folder. Everything else belongs to the application.
chmod 755 "$APP" "$APP/public"
chmod 700 "$APP"/{app,config,database,routes,storage}

say '3. Settings and database'
systemctl enable --now mariadb
if [ ! -f "$APP/.env" ]; then
  # Gets its real name at the end, so a run that stops half way starts here again.
  new="$APP/.env.new"
  install -o "$NAME" -g "$NAME" -m 600 "$APP/.env.example" "$new"
  secret() { openssl rand -hex 20; }
  set_env() { if grep -q "^$1=" "$new"; then sed -i "s|^$1=.*|$1=$2|" "$new"; else echo "$1=$2" >> "$new"; fi; }
  password=$(secret)
  set_env APP_ENV production; set_env APP_DEBUG false; set_env APP_URL "https://$DOMAIN"; set_env LOG_STACK daily; set_env LOG_LEVEL warning
  set_env DB_CONNECTION mysql; set_env DB_HOST localhost; set_env DB_DATABASE "$NAME"; set_env DB_USERNAME "$NAME"; set_env DB_PASSWORD "$password"
  set_env PAYMENTS_DEMO false; set_env SESSION_SECURE_COOKIE true; set_env BACKUP_PASSWORD "$(secret)"
  for demo in DEMO_ADMIN_EMAIL DEMO_ADMIN_PASSWORD DEMO_PASSWORD; do set_env $demo ''; done
  mariadb -e "CREATE DATABASE IF NOT EXISTS \`$NAME\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    CREATE USER IF NOT EXISTS '$NAME'@'localhost'; ALTER USER '$NAME'@'localhost' IDENTIFIED BY '$password';
    GRANT ALL PRIVILEGES ON \`$NAME\`.* TO '$NAME'@'localhost'; FLUSH PRIVILEGES;"
  mv "$new" "$APP/.env"
fi

say '4. Application'
as_app composer install --no-dev --optimize-autoloader --no-interaction --no-progress
grep -q '^APP_KEY=base64' "$APP/.env" || as_app "php$PHP" artisan key:generate --force
as_app "php$PHP" artisan migrate --seed --force
as_app "php$PHP" artisan optimize

say '5. Web server'
fill() { sed "s|@DOMAIN@|$DOMAIN|g; s|@APP@|$APP|g; s|@NAME@|$NAME|g" "$1"; }
fill "$APP/deploy/php-fpm.conf" > "/etc/php/$PHP/fpm/pool.d/$NAME.conf"
# Certbot writes into this file, so it is only made once.
[ -f "/etc/nginx/sites-available/$NAME" ] || fill "$APP/deploy/nginx.conf" > "/etc/nginx/sites-available/$NAME"
ln -sf "/etc/nginx/sites-available/$NAME" "/etc/nginx/sites-enabled/$NAME"
nginx -t
systemctl enable --now "php$PHP-fpm" nginx cron
systemctl restart "php$PHP-fpm"
systemctl reload nginx

say '6. Every minute: reminders, renewals and backups'
echo "* * * * * $NAME cd $APP && php$PHP artisan schedule:run >> /dev/null 2>&1" > "/etc/cron.d/$NAME"
as_app "php$PHP" artisan club:hourly

say '7. Security'
printf 'APT::Periodic::Update-Package-Lists "1";\nAPT::Periodic::Unattended-Upgrade "1";\n' > /etc/apt/apt.conf.d/20auto-upgrades
if [ -n "$others" ]; then
  echo "This server has other websites ($(echo $others)), so its firewall was not changed."
else
  for port in $(sshd -T 2>/dev/null | awk '$1 == "port" {print $2}'); do ufw allow "$port/tcp"; done
  ufw allow OpenSSH 2>/dev/null || ufw allow 22/tcp
  ufw allow 'Nginx Full'
  ufw --force enable
fi

if [ "${HTTPS:-yes}" = yes ]; then
  say '8. Certificate for https'
  certbot --nginx --non-interactive --agree-tos --redirect -m "$EMAIL" -d "$DOMAIN"
fi

say 'Done. What is still missing:'
as_app "php$PHP" artisan backup:make
as_app "php$PHP" artisan backup:restore --test
as_app "php$PHP" artisan club:check || true
cat <<TEXT

Next:
  Make the first Admin:   cd $APP && sudo -u $NAME php$PHP artisan admin:create
  Change the settings:    sudo nano $APP/.env   and then   sudo bash $APP/deploy/update.sh
  Keep a copy of APP_KEY and BACKUP_PASSWORD from .env in a password manager. Without them, medical notes and backups cannot be read.
TEXT
