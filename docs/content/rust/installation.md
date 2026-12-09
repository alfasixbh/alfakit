---
title: Installing AlfaKit for Laravel Rust
description: 'Add the alfakit crate from crates.io to a Laravel Rust application, run alfakit:install, migrate and sign in to your first panel.'
php: getting-started/installation
---

# Installing AlfaKit for Laravel Rust

## Requirements

- Rust 1.99 or newer (the crate uses edition 2024)
- Laravel Rust 0.3 (`laravel-rust = "0.3"`) and the Laravel installer with Laravel Rust support (`laravel new my-app --rust`)
- Node and npm, for the frontend build
- SQLite, PostgreSQL or MySQL, as your application already uses

The installer sets up the React renderer (`@alfakit/react`) in the starter's Vite build. It does not set up `@alfakit/vue` or `@alfakit/svelte`, and the port has not been tested with them.

## 1. Create an application

```bash
laravel new my-app --rust
cd my-app
```

The starter uses PostgreSQL. To use SQLite instead, switch the `laravel-rust` feature in `Cargo.toml` from `database-postgres` to `database-sqlite` and point `.env` at a file:

```ini
DB_CONNECTION=sqlite
DATABASE_URL=sqlite://database/database.sqlite?mode=rwc
```

## 2. Add the crate

```bash
cargo add alfakit --features sqlite      # or postgres, or mysql
```

The crate is on [crates.io](https://crates.io/crates/alfakit) as `alfakit = "0.1"`. Pick the feature that matches the database driver your application turns on in `laravel-rust` (`database-sqlite`, `database-postgres` or `database-mysql`); the crate's `sqlite`, `postgres` and `mysql` features forward to those.

## 3. Register the commands

AlfaKit's commands come from a service provider. Add it in `src/app.rs`:

```rust
Application::configure()
    .with_providers(|providers| {
        providers.add(alfakit::AlfakitServiceProvider);
    })
    // .with_migrations(…), .with_auth(…), .with_routing(…) as before
```

This gives the application `alfakit:install`, `alfakit:doctor` and the `make:alfakit-*` generators. Adding the crate and the provider are the only manual steps.

## 4. Run the installer

```bash
laravel alfakit:install
```

| Option           | Default    | What it does                                                                           |
| ---------------- | ---------- | -------------------------------------------------------------------------------------- |
| `--panel=<id>`   | `admin`    | The panel id, also its module (`src/<id>/mod.rs`)                                      |
| `--path=<path>`  | the id     | The panel's URL path                                                                   |
| `--brand=<name>` | `APP_NAME` | The name in the sidebar                                                                |
| `--force`        | off        | Overwrite files that already exist (a panel module that already holds a panel is kept) |
| `--no-npm`       | off        | Don't run `npm install`                                                                |

It writes:

| File                           | What it is                                                                                                |
| ------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `resources/js/alfakit/app.tsx` | The panel's frontend entry: calls `createAlfakit()` and imports the stylesheet                            |
| `resources/css/alfakit.css`    | Tailwind, `tw-animate-css` and `@alfakit/react/styles.css`, with `@source` lines for AlfaKit's components |
| `resources/views/alfakit.html` | The panel's root view                                                                                     |
| `src/admin/mod.rs`             | The panel, with its sign-in, password reset and profile pages, and `impl HasPanelUser for User`           |

and changes:

- `package.json`: adds `@alfakit/react` (`^0.2.13`) and `tw-animate-css`, then runs `npm install`;
- `vite.config.ts`: adds `resources/js/alfakit/app.tsx` to the `input` of the `laravel()` plugin;
- `src/lib.rs`: `pub mod admin;`;
- `src/routes/web.rs`: `crate::admin::routes(route);`, before the fallback route.

Running it again changes nothing. `--force` rewrites the entry, stylesheet and root view from the templates, but keeps a panel module that already holds a panel, with the resources registered on it. The generated panel:

```rust
pub fn routes(route: &mut Router) {
    Panel::<User>::new("admin")
        .path("admin")
        .brand("My App")
        .root_view("alfakit")
        .login()
        .password_reset()
        .profile(update_profile)
        .routes(route);
}
```

The sign-in, password reset and profile pages are AlfaKit's own (`/admin/login`, `/admin/password-reset/request`, `/admin/profile`); your application needs no sign-in page. `update_profile`, in the same file, saves a new name and email to the `users` table. See [Authentication](authentication).

The root view, `resources/views/alfakit.html`, loads the panel's own entry (`vite("resources/js/alfakit/app.tsx")`) instead of your application's, so the panel and the rest of your Inertia application have separate frontends.

The panel signs in `crate::models::User`. If your user model lives elsewhere, change the import in `src/admin/mod.rs`; the type must implement `HasPanelUser` (see [Panels](panels#the-user-type)).

## 5. Migrate and seed

```bash
laravel migrate
laravel db:seed
```

AlfaKit has no tables of its own; it needs the starter's `users` table (and `sessions` with the database session driver). The starter's seeder creates `test@example.com` with the password `password`; any row of `users` can sign in. For the notifications bell, add the `notifications` table (see [Actions](actions#database-notifications)).

## 6. Add a resource, build and sign in

```bash
laravel make:alfakit-resource Post --generate
npm run build        # or npm run dev while you work
laravel serve
```

`--generate` reads the table's columns, so the `posts` table must exist (add its migration and run `laravel migrate` first). Open `/admin/login` and sign in. See [Commands](generators) for `--generate` and the other generators.

## 7. Check the setup

```bash
laravel alfakit:doctor
```

The doctor checks the npm packages, stylesheet, entry, root view and Vite input, that each panel is declared in `src/lib.rs` and routed in `src/routes`, that a user type implements `HasPanelUser`, that each panel has a sign-in page, and that the database is reachable and the `users` table and each resource's table exist. It prints how to fix each failure. `--strict` also fails on warnings (no resource yet, frontend not built).

## Updating

```bash
cargo update -p alfakit
```

moves to the newest `0.1.x` release. While the crate is `0.x`, a minor release (`0.2`) may change the API: read the [changelog](https://github.com/alfasixbh/alfakit-rust/blob/main/CHANGELOG.md) before you change the requirement in `Cargo.toml`. The installer adds `@alfakit/react` at `^0.2.13`, the renderer version the crate is tested against.
