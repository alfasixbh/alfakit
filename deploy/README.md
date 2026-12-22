# Deploying alfakit.dev

One Ubuntu 24.04 VPS (8 GB RAM is plenty) behind Cloudflare's free plan serves:

| Host                    | What                                       | Runs as                                  |
| ----------------------- | ------------------------------------------ | ---------------------------------------- |
| `alfakit.dev`           | the website and docs (`docs/`)             | PHP-FPM pool `docs`                      |
| `demo.alfakit.dev`      | the PHP demo, React/Vue/Svelte (`demo/`)   | PHP-FPM pool `demo` + `alfakit-demo-ssr` |
| `demo-rust.alfakit.dev` | the Laravel Rust playground (alfakit-rust) | `alfakit-demo-rust` on 127.0.0.1:8201    |
| `demo-go.alfakit.dev`   | the Laravel Go playground (alfakit-go)     | `alfakit-demo-go` on 127.0.0.1:8211      |

Every demo shares one login, `demo@alfakit.dev` / `password`, shown on its sign-in page, and resets every hour. Memory under load: about 3 GB in all (two PHP-FPM pools of 16 workers, the SSR server, about 25 MB for each of the Rust and Go servers).

Files in this folder:

| File                              | Installed as                                                             |
| --------------------------------- | ------------------------------------------------------------------------ |
| `provision.sh`                    | run once as root: packages, user `alfakit`, firewall, swap, configs      |
| `deploy.sh`                       | run as `alfakit` for every deploy and update                             |
| `nginx/alfakit.conf`              | `/etc/nginx/sites-available/alfakit.conf`                                |
| `php/alfakit-pools.conf`          | `/etc/php/8.4/fpm/pool.d/alfakit.conf`                                   |
| `php/opcache.ini`                 | `/etc/php/8.4/fpm/conf.d/99-alfakit-opcache.ini`                         |
| `cloudflare-ips.sh`               | `/usr/local/bin/alfakit-cloudflare-ips` (weekly, Cloudflare's IP ranges) |
| `systemd/*`                       | `/etc/systemd/system/`                                                   |
| `env/docs.env`, `env/demo-go.env` | the `.env` of the website and of the Go demo                             |

## 1. Cloudflare and DNS

1. Add `alfakit.dev` to Cloudflare (free plan) and change the domain's nameservers at the registrar to the two Cloudflare gives you.
2. DNS records, all **proxied** (orange cloud), pointing at the VPS's IPv4 address (and an `AAAA` record for IPv6 if the VPS has one): `alfakit.dev`, `www`, `demo`, `demo-rust`, `demo-go`.
3. **SSL/TLS → Overview:** mode **Full (strict)**. **Edge Certificates:** "Always Use HTTPS" on.

Cloudflare's free certificate covers `alfakit.dev` and one level of subdomains (`*.alfakit.dev`), which is why the demos are `demo-rust` and `demo-go`, not `rust.demo`.

## 2. Origin certificate

**SSL/TLS → Origin Server → Create Certificate**, hostnames `alfakit.dev` and `*.alfakit.dev`, 15 years, PEM. On the server, after step 3:

```bash
nano /etc/ssl/cloudflare/alfakit.dev.pem     # paste the certificate
nano /etc/ssl/cloudflare/alfakit.dev.key     # paste the private key
chmod 600 /etc/ssl/cloudflare/alfakit.dev.key
nginx -t && systemctl reload nginx
```

## 3. Provision the server (once, as root)

```bash
apt-get update && apt-get install -y git
git clone https://github.com/alfasixbh/alfakit.git /root/alfakit-kit
bash /root/alfakit-kit/deploy/provision.sh
```

It installs Nginx, PHP 8.4-FPM, Composer, Node 22 + pnpm, Rust 1.100.1 and Go 1.27.5; creates the user `alfakit`, a 2 GB swap file, the firewall (SSH, HTTP, HTTPS only), fail2ban and automatic security updates; and installs the PHP and Nginx configuration above. Then do step 2.

## 4. First deploy

```bash
# as root: the website's .env, then the code
mkdir -p /var/www/alfakit && chown alfakit:alfakit /var/www/alfakit
sudo -iu alfakit git clone https://github.com/alfasixbh/alfakit.git /var/www/alfakit
sudo -iu alfakit cp /var/www/alfakit/deploy/env/docs.env /var/www/alfakit/docs/.env
sudo -iu alfakit cp /var/www/alfakit/demo/.env.example /var/www/alfakit/demo/.env
sudo -iu alfakit bash -c "echo 'SESSION_SECURE_COOKIE=true' >> /var/www/alfakit/demo/.env"
sudo -iu alfakit sed -i 's|^APP_URL=.*|APP_URL=https://demo.alfakit.dev|' /var/www/alfakit/demo/.env

# as alfakit: builds everything; keys, databases and the demos' data are created on the first run
sudo -iu alfakit bash /var/www/alfakit/deploy/deploy.sh

# as root: the services
cp /var/www/alfakit/deploy/systemd/* /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now alfakit-docs-ssr alfakit-demo-ssr alfakit-demo-rust alfakit-demo-go
systemctl enable --now alfakit-demo-rust-reset.timer alfakit-demo-go-reset.timer
echo '* * * * * alfakit cd /var/www/alfakit/demo && php artisan schedule:run >> /dev/null 2>&1' > /etc/cron.d/alfakit-demo
sudo -iu alfakit sed -i 's|^INERTIA_SSR_ENABLED=.*|INERTIA_SSR_ENABLED=true|' /var/www/alfakit/demo/.env
sudo -iu alfakit bash -c 'cd /var/www/alfakit/demo && php artisan config:cache'
systemctl reload php8.4-fpm nginx

# the website's own admin panel (/admin, page feedback): one user
sudo -iu alfakit bash -c 'cd /var/www/alfakit/docs && php artisan make:alfakit-user'
```

The PHP demo resets through Laravel's scheduler (the cron line), the Rust and Go demos through their systemd timers, all on the hour.

## 5. Updating

```bash
sudo -iu alfakit bash /var/www/alfakit/deploy/deploy.sh            # everything
sudo -iu alfakit bash /var/www/alfakit/deploy/deploy.sh docs       # or only: docs demo rust go
```

To go back to an earlier release, name its tag (`ALFAKIT_RUST_REF` and `ALFAKIT_GO_REF` do the same for the other two):

```bash
sudo -iu alfakit env ALFAKIT_REF=v1.0.0 bash /var/www/alfakit/deploy/deploy.sh docs demo
```

Without them it pulls each repository's `main`, rebuilds, caches and reloads PHP-FPM or restarts the service. The PHP demo is reset on every deploy.

PHP security releases install by themselves overnight (`provision.sh` lets unattended-upgrades take PHP from the ondrej PPA, not only Ubuntu's archive). To install one at once, for example on the day of a critical release:

```bash
apt-get update && apt-get install --only-upgrade -y 'php8.4-*' && php -v
```

The website's database is backed up every night to `/var/backups/alfakit` (14 days). Copy that folder off the server now and then: a backup on the same disk doesn't survive losing the server.

**Mail:** the website and the PHP demo ship with `MAIL_MAILER=log`, so nothing is sent. To reset a website admin's password without mail, create a new admin with `make:alfakit-user`, or set real SMTP details in `docs/.env` and run `php artisan config:cache`.

## 6. Checking it

```bash
curl -sI https://alfakit.dev | head -1                 # HTTP/2 200
curl -s https://alfakit.dev/up > /dev/null && echo up
curl -s https://alfakit.dev/features | grep -c '<h1'    # 1: rendered on the server
curl -sI https://demo.alfakit.dev/react/admin/login | head -1
curl -s https://demo-rust.alfakit.dev/up; curl -s https://demo-go.alfakit.dev/up
systemctl --no-pager status alfakit-docs-ssr alfakit-demo-rust alfakit-demo-go alfakit-demo-ssr
systemctl list-timers 'alfakit-*'
journalctl -u alfakit-demo-rust -n 50                  # the Rust and Go demos log to journald
tail -n 50 /var/www/alfakit/docs/storage/logs/laravel-*.log
```

## Traffic

- **Cloudflare caches** the built assets (`/build/*`, one year, `immutable`) and images at its edge, so most bytes never reach the server. Pages are not cached there: they carry a session cookie.
- **PHP:** OPcache with `validate_timestamps=0` (`deploy.sh` reloads PHP-FPM), `php artisan optimize` and `alfakit:optimize`, file sessions and cache. Rendered docs pages are cached for a day by the site itself. Two pools of 16 workers each, so a busy demo can't slow the website; requests above that wait in a queue of 1,024 instead of failing.
- **Limits per visitor** (Nginx, real IP from Cloudflare): 20 requests a second on the website and 10 on the demos, with bursts, plus 40 connections. The demos add their own limits on writes and uploads.
- **SQLite:** `DB_BUSY_TIMEOUT=5000` makes PHP workers wait for a lock instead of failing; the Rust and Go demos use WAL and the same timeout.
- If the CPU is the limit (Contabo shares cores), turn off the demo's SSR (`INERTIA_SSR_ENABLED=false`, then `php artisan config:cache`): pages then render in the browser.
