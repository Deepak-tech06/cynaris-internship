#!/usr/bin/env bash
set -e

PORT="${PORT:-80}"
sed -ri "s/Listen 80/Listen ${PORT}/" /etc/apache2/ports.conf
sed -ri "s/<VirtualHost \*:80>/<VirtualHost *:${PORT}>/" /etc/apache2/sites-available/000-default.conf

php artisan config:clear
php artisan route:clear
php artisan config:cache
php artisan route:cache

php artisan migrate --force
php artisan db:seed --class=KitchenSeeder --force
php artisan db:seed --class=MenuItemSeeder --force

if [ -n "${SEED_ADMIN_PASSWORD}" ]; then
  USER_COUNT=$(php -r "require 'vendor/autoload.php'; \$app = require 'bootstrap/app.php'; \$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap(); echo App\Models\User::count();")
  if [ "${USER_COUNT}" = "0" ]; then
    php artisan db:seed --class=UserSeeder --force
  fi
fi

exec apache2-foreground
