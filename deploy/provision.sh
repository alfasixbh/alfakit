#!/usr/bin/env bash
# One-time set-up of a fresh Ubuntu 24.04 VPS (x86_64 or arm64) for the AlfaKit website and demos:
# Nginx, PHP 8.4-FPM, Node 22 + pnpm, Rust 1.100.1, Go 1.27.5, a firewall, swap and automatic
# security updates. Run as root:  bash provision.sh
#
# It creates the user `alfakit`, which owns /var/www and runs PHP-FPM, the SSR server and the
# Rust and Go demos. Re-running it is safe.
set -euo pipefail

[ "$(id -u)" -eq 0 ] || { echo "Run as root." >&2; exit 1; }

export DEBIAN_FRONTEND=noninteractive
RUST_TOOLCHAIN=1.100.1
GO_VERSION=1.27.5
ARCH=$(dpkg --print-architecture)   # amd64 or arm64

echo "==> Packages"
apt-get update -q
apt-get install -yq software-properties-common ca-certificates curl gnupg git unzip sqlite3 \
    nginx rsync ufw fail2ban unattended-upgrades build-essential pkg-config libssl-dev
add-apt-repository -y ppa:ondrej/php
apt-get update -q
apt-get install -yq php8.4-fpm php8.4-cli php8.4-sqlite3 php8.4-intl php8.4-mbstring php8.4-xml \
    php8.4-curl php8.4-zip php8.4-gd php8.4-bcmath php8.4-opcache

if ! command -v composer >/dev/null; then
    curl -fsSL https://getcomposer.org/installer -o /tmp/composer-setup.php
    php /tmp/composer-setup.php --install-dir=/usr/local/bin --filename=composer
    rm /tmp/composer-setup.php
fi

if ! /usr/bin/node --version 2>/dev/null | grep -q '^v22'; then     # the services start /usr/bin/node
    curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
    apt-get install -yq nodejs
fi
corepack enable

echo "==> User alfakit"
id alfakit >/dev/null 2>&1 || useradd --create-home --shell /bin/bash alfakit
usermod -aG alfakit www-data           # Nginx reads public/ and build output
mkdir -p /var/www
chown alfakit:alfakit /var/www

# deploy.sh (run as alfakit) may reload PHP-FPM and restart the demo services, nothing else.
cat > /etc/sudoers.d/alfakit <<'SUDO'
alfakit ALL=(root) NOPASSWD: /usr/bin/systemctl reload php8.4-fpm, /usr/bin/systemctl restart alfakit-docs-ssr, /usr/bin/systemctl restart alfakit-demo-ssr, /usr/bin/systemctl restart alfakit-demo-rust, /usr/bin/systemctl restart alfakit-demo-go
SUDO
chmod 440 /etc/sudoers.d/alfakit
visudo -cf /etc/sudoers.d/alfakit

echo "==> Rust ${RUST_TOOLCHAIN} and Go ${GO_VERSION}"
sudo -u alfakit bash -lc "command -v rustup >/dev/null || curl -fsSL https://sh.rustup.rs | sh -s -- -y --profile minimal --default-toolchain none"
sudo -u alfakit bash -lc "source ~/.cargo/env && rustup toolchain install ${RUST_TOOLCHAIN} --profile minimal"
if ! /usr/local/go/bin/go version 2>/dev/null | grep -q "go${GO_VERSION} "; then
    curl -fsSL "https://go.dev/dl/go${GO_VERSION}.linux-${ARCH}.tar.gz" -o /tmp/go.tgz
    rm -rf /usr/local/go && tar -C /usr/local -xzf /tmp/go.tgz && rm /tmp/go.tgz
fi
grep -q /usr/local/go/bin /home/alfakit/.profile || echo 'export PATH="$PATH:/usr/local/go/bin:$HOME/go/bin"' >> /home/alfakit/.profile

echo "==> Swap (2 GB)"
if ! swapon --show | grep -q /swapfile; then
    fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
    grep -q /swapfile /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
    sysctl -w vm.swappiness=10 && echo 'vm.swappiness=10' > /etc/sysctl.d/99-swappiness.conf
fi

echo "==> Firewall: SSH, HTTP, HTTPS"
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable

echo "==> Automatic security updates and fail2ban"
dpkg-reconfigure -f noninteractive unattended-upgrades
# Ubuntu's defaults only cover Ubuntu's own archive; PHP comes from the ondrej PPA, so its
# security releases would never install by themselves. Allow that origin too. PHP-FPM restarts
# itself when the package is upgraded.
cat > /etc/apt/apt.conf.d/52alfakit-php <<'APT'
Unattended-Upgrade::Origins-Pattern {
    "origin=LP-PPA-ondrej-php";
};
APT
systemctl enable --now fail2ban

echo "==> PHP and Nginx configuration from this kit"
KIT=$(cd "$(dirname "$0")" && pwd)
install -m 644 "$KIT/php/opcache.ini" /etc/php/8.4/mods-available/alfakit-opcache.ini
ln -sf /etc/php/8.4/mods-available/alfakit-opcache.ini /etc/php/8.4/fpm/conf.d/99-alfakit-opcache.ini
install -m 644 "$KIT/php/alfakit-pools.conf" /etc/php/8.4/fpm/pool.d/alfakit.conf
rm -f /etc/php/8.4/fpm/pool.d/www.conf
install -m 644 "$KIT/nginx/alfakit.conf" /etc/nginx/sites-available/alfakit.conf
ln -sf /etc/nginx/sites-available/alfakit.conf /etc/nginx/sites-enabled/alfakit.conf
rm -f /etc/nginx/sites-enabled/default
install -m 755 "$KIT/cloudflare-ips.sh" /usr/local/bin/alfakit-cloudflare-ips
/usr/local/bin/alfakit-cloudflare-ips
echo '0 4 * * 1 root /usr/local/bin/alfakit-cloudflare-ips' > /etc/cron.d/alfakit-cloudflare-ips

echo "==> Nightly backup of the website's database (feedback and admin users), kept 14 days"
cat > /usr/local/bin/alfakit-backup <<'BACKUP'
#!/usr/bin/env bash
set -euo pipefail
db=/var/www/alfakit/docs/database/database.sqlite
dir=/var/backups/alfakit
[ -f "$db" ] || exit 0
install -d -m 700 "$dir"
sqlite3 "$db" ".backup '$dir/docs-$(date +%F).sqlite'"
gzip -f "$dir/docs-$(date +%F).sqlite"
find "$dir" -name 'docs-*.sqlite.gz' -mtime +14 -delete
BACKUP
chmod 755 /usr/local/bin/alfakit-backup
echo '30 3 * * * root /usr/local/bin/alfakit-backup' > /etc/cron.d/alfakit-backup

mkdir -p /etc/ssl/cloudflare
if [ ! -f /etc/ssl/cloudflare/alfakit.dev.pem ]; then
    echo
    echo "!! Put the Cloudflare origin certificate in /etc/ssl/cloudflare/alfakit.dev.pem and its key"
    echo "!! in /etc/ssl/cloudflare/alfakit.dev.key (deploy/README.md, step 2), then: systemctl reload nginx"
else
    nginx -t && systemctl reload nginx
fi
systemctl restart php8.4-fpm

echo "==> Done. Next: deploy/README.md, step 4 (first deploy)."
