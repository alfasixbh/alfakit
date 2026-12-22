#!/usr/bin/env bash
# Deploys (or updates) the website, the PHP demo and the Rust and Go demos from their main
# branches. Run as the alfakit user:  bash /var/www/alfakit/deploy/deploy.sh [site ...]
#   sites: docs demo rust go (default: all four)
# ALFAKIT_REF, ALFAKIT_RUST_REF and ALFAKIT_GO_REF pick a branch or tag instead of main.
# The first run clones the repositories; deploy/README.md lists the one-time steps around it.
set -euo pipefail

[ "$(id -un)" = "alfakit" ] || { echo "Run as the alfakit user: sudo -iu alfakit bash $0 $*" >&2; exit 1; }

# The monorepo checkout below may change this very file; run from a copy.
if [ -z "${ALFAKIT_DEPLOY_KIT:-}" ]; then
    ALFAKIT_DEPLOY_KIT=$(cd "$(dirname "$0")" && pwd)
    copy=$(mktemp)
    cp "$0" "$copy"
    ALFAKIT_DEPLOY_KIT=$ALFAKIT_DEPLOY_KIT exec bash "$copy" "$@"
fi

export PATH="$HOME/.cargo/bin:/usr/local/go/bin:$HOME/go/bin:$PATH"
export RUSTUP_TOOLCHAIN=1.100.1
export COMPOSER_NO_INTERACTION=1

WWW=/var/www
MONO=$WWW/alfakit
RUST=$WWW/alfakit-rust
GO=$WWW/alfakit-go
GO_DEMO=$WWW/alfakit-go-demo
KIT=$ALFAKIT_DEPLOY_KIT
sites=("$@")
[ ${#sites[@]} -eq 0 ] && sites=(docs demo rust go)

want() { local s; for s in "${sites[@]}"; do [ "$s" = "$1" ] && return 0; done; return 1; }
step() { printf '\n==> %s\n' "$*"; }

checkout() { # repo url, directory, branch or tag
    [ -d "$2/.git" ] || git clone --quiet --no-checkout "$1" "$2"
    git -C "$2" fetch --quiet --force --tags origin "$3"
    git -C "$2" checkout --quiet --force --detach FETCH_HEAD
}

# --- website and PHP demo (one monorepo, shared packages) -------------------------------------
if want docs || want demo; then
    step "Monorepo"
    checkout https://github.com/alfasixbh/alfakit.git "$MONO" "${ALFAKIT_REF:-main}"
    cd "$MONO"
    pnpm install --frozen-lockfile
    pnpm build
fi

laravel_app() { # directory; the .env must exist (deploy/README.md, step 4)
    cd "$1"
    [ -f .env ] || { echo "Missing $1/.env (deploy/README.md, step 4)." >&2; exit 1; }
    composer install --no-dev --optimize-autoloader --quiet
    grep -q '^APP_KEY=base64' .env || php artisan key:generate --force
    [ -f database/database.sqlite ] || touch database/database.sqlite
    php artisan storage:link --quiet 2>/dev/null || true
}

if want docs; then
    step "Website (alfakit.dev)"
    laravel_app "$MONO/docs"
    php artisan migrate --force
    pnpm --filter @alfakit/docs build:ssr
    php artisan optimize
    php artisan alfakit:optimize
    sudo -n systemctl restart alfakit-docs-ssr 2>/dev/null || echo "   (restart alfakit-docs-ssr as root if it runs)"
fi

if want demo; then
    step "PHP demo (demo.alfakit.dev)"
    laravel_app "$MONO/demo"
    pnpm --filter @alfakit/demo build:ssr
    php artisan optimize
    php artisan alfakit:optimize
    php artisan demo:reset
    sudo -n systemctl restart alfakit-demo-ssr 2>/dev/null || echo "   (restart alfakit-demo-ssr as root if it runs)"
fi

if want docs || want demo; then
    # OPcache never re-reads files on its own (php/opcache.ini).
    sudo -n systemctl reload php8.4-fpm 2>/dev/null || echo "   !! Reload PHP-FPM as root: systemctl reload php8.4-fpm"
fi

# --- Laravel Rust and Laravel Go playgrounds -------------------------------------------------
if want rust; then
    step "Rust demo (demo-rust.alfakit.dev)"
    checkout https://github.com/alfasixbh/alfakit-rust.git "$RUST" "${ALFAKIT_RUST_REF:-main}"
    cd "$RUST"
    cargo build --release -p alfakit-playground
    cd playground
    npm ci --no-audit --no-fund
    npm run build
    install -m 755 ../target/release/alfakit-playground ./alfakit-playground.new
    mv -f ./alfakit-playground.new ./alfakit-playground      # atomic: the running server keeps its copy
    if [ ! -f .env ]; then                                    # first deploy (playground/DEMO.md)
        cp .env.demo.example .env
        sed -i "s|^APP_KEY=.*|APP_KEY=$(./alfakit-playground key:generate --show)|" .env
        chmod 600 .env
        mkdir -p storage/framework
        ./alfakit-playground demo:reset
    fi
    sudo -n systemctl restart alfakit-demo-rust 2>/dev/null || echo "   !! Restart as root: systemctl restart alfakit-demo-rust"
fi

if want go; then
    step "Go demo (demo-go.alfakit.dev)"
    checkout https://github.com/alfasixbh/alfakit-go.git "$GO" "${ALFAKIT_GO_REF:-main}"
    cd "$GO/playground"
    npm ci --no-audit --no-fund
    npm run build
    CGO_ENABLED=0 go build -trimpath -o app.new .
    mkdir -p "$GO_DEMO/storage" "$GO_DEMO/public"
    rsync -a --delete public/ "$GO_DEMO/public/"
    mv -f app.new "$GO_DEMO/app.new" && mv -f "$GO_DEMO/app.new" "$GO_DEMO/app"
    cd "$GO_DEMO"
    if [ ! -f .env ]; then                                    # first deploy (playground/DEMO.md)
        cp "$KIT/env/demo-go.env" .env
        sed -i "s|^APP_KEY=.*|APP_KEY=$(./app key:generate --show)|" .env
        chmod 600 .env
        ALFAKIT_RENDERER=react ./app demo:reset
    fi
    sudo -n systemctl restart alfakit-demo-go 2>/dev/null || echo "   !! Restart as root: systemctl restart alfakit-demo-go"
fi

step "Done: ${sites[*]}"
