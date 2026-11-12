#!/bin/bash
set -euo pipefail
install -d -m 755 /var/www/veil-acme/.well-known/acme-challenge
test ! -e /etc/apache2/sites-available/veil-api.techover.pro.conf
cat > /etc/apache2/sites-available/veil-api.techover.pro.conf <<'APACHE'
<VirtualHost *:80>
    ServerName veil-api.techover.pro
    DocumentRoot /var/www/veil-acme
    <Directory /var/www/veil-acme>
        Require all granted
    </Directory>
    ErrorLog ${APACHE_LOG_DIR}/veil-api-error.log
    CustomLog ${APACHE_LOG_DIR}/veil-api-access.log combined
</VirtualHost>
APACHE
a2ensite veil-api.techover.pro.conf
apache2ctl configtest
systemctl reload apache2
certbot certonly --webroot -w /var/www/veil-acme -d veil-api.techover.pro --non-interactive --agree-tos --register-unsafely-without-email
a2enmod proxy_http
cat > /etc/apache2/sites-available/veil-api.techover.pro.conf <<'APACHE'
<VirtualHost *:80>
    ServerName veil-api.techover.pro
    DocumentRoot /var/www/veil-acme
    <Directory /var/www/veil-acme>
        Require all granted
    </Directory>
    RewriteEngine On
    RewriteCond %{REQUEST_URI} !^/\.well-known/acme-challenge/
    RewriteRule ^ https://veil-api.techover.pro%{REQUEST_URI} [R=301,L]
</VirtualHost>
<VirtualHost *:443>
    ServerName veil-api.techover.pro
    SSLEngine on
    SSLCertificateFile /etc/letsencrypt/live/veil-api.techover.pro/fullchain.pem
    SSLCertificateKeyFile /etc/letsencrypt/live/veil-api.techover.pro/privkey.pem
    Include /etc/letsencrypt/options-ssl-apache.conf
    ProxyPreserveHost On
    RequestHeader set X-Forwarded-Proto "https"
    ProxyPass / http://127.0.0.1:3100/ connectiontimeout=5 timeout=60
    ProxyPassReverse / http://127.0.0.1:3100/
    LimitRequestBody 20971520
    Header always set X-Content-Type-Options "nosniff"
    ErrorLog ${APACHE_LOG_DIR}/veil-api-error.log
    CustomLog ${APACHE_LOG_DIR}/veil-api-access.log combined
</VirtualHost>
APACHE
apache2ctl configtest
systemctl reload apache2
install -d /etc/letsencrypt/renewal-hooks/deploy
cat > /etc/letsencrypt/renewal-hooks/deploy/veil-apache-reload.sh <<'HOOK'
#!/bin/sh
apache2ctl configtest && systemctl reload apache2
HOOK
chmod 755 /etc/letsencrypt/renewal-hooks/deploy/veil-apache-reload.sh
systemctl is-active certbot.timer
