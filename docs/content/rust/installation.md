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
- SQLite, PostgreSQL, MySQL or MariaDB, as your application already uses (see [Databases](#databases))

The installer sets up `@alfakit/react` by default, or `@alfakit/vue` or `@alfakit/svelte` with `--renderer` (see [Vue or Svelte](#vue-or-svelte)).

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
cargo add alfakit
```

The crate is on [crates.io](https://crates.io/crates/alfakit) as `alfakit = "0.2"`. The database driver is chosen on `laravel-rust`, as your application already does (`database-sqlite`, `database-postgres` or `database-mysql`); the crate picks it up from there. Its `sqlite`, `postgres` and `mysql` features forward to those same `laravel-rust` features.

### Databases

SQLite, PostgreSQL, MySQL and MariaDB work; CI runs the crate's database tests on PostgreSQL 17, MySQL 8 and MariaDB 11, and the browser tests on SQLite, PostgreSQL 17 and MySQL 8. Search ignores case everywhere (`ilike` on PostgreSQL), and `%`, `_` and `\` typed into a search match only themselves. Points to know:

- **MariaDB:** use a `mariadb://` URL (`DATABASE_URL=mariadb://root@127.0.0.1:3306/app`). With `mysql://`, Laravel Rust writes MySQL 8's upsert syntax, which MariaDB rejects (the database session and cache stores use it).
- **Casts:** SQLite and MySQL store booleans as `0`/`1` and JSON as text, and MySQL returns `date` columns like date-times. Declare them on the source: `TableSource::new("posts").cast("is_featured", Cast::Boolean).cast("meta", Cast::Json).cast("published_on", Cast::Date)`. `make:alfakit-resource --generate` writes these for you.
- **Types:** dates, times, timestamps and decimals read as text (`2026-01-05`, `2026-01-05 10:30:00`, `09:15:00`, `12.50`) on every database, as SQLite and Eloquent give them; timestamps are read in UTC.
- **Sorting:** PostgreSQL puts `null` last when sorting up, SQLite and MySQL first (as in the PHP package).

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
| `--renderer=<r>` | detected   | `react`, `vue` or `svelte`: the renderer that draws the panel (see below)              |
| `--panel=<id>`   | `admin`    | The panel id, also its module (`src/<id>/mod.rs`)                                      |
| `--path=<path>`  | the id     | The panel's URL path                                                                   |
| `--brand=<name>` | `APP_NAME` | The name in the sidebar                                                                |
| `--force`        | off        | Overwrite files that already exist (a panel module that already holds a panel is kept) |
| `--no-npm`       | off        | Don't run `npm install`                                                                |

It writes:

| File                           | What it is                                                                                                   |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| `resources/js/alfakit/app.tsx` | The panel's frontend entry (`app.ts` for Vue and Svelte): calls `createAlfakit()` and imports the stylesheet |
| `resources/css/alfakit.css`    | Tailwind, `tw-animate-css` and the renderer's `styles.css`, with `@source` lines for AlfaKit's components    |
| `resources/views/alfakit.html` | The panel's root view, with `lang` and `dir` from the panel's locale                                         |
| `src/admin/mod.rs`             | The panel, with its sign-in, password reset and profile pages, and `impl HasPanelUser for User`              |

and changes:

- `package.json`: adds `@alfakit/react` (`^0.2.14`, or `@alfakit/vue` / `@alfakit/svelte` with the packages listed under [Vue or Svelte](#vue-or-svelte)) and `tw-animate-css`, then runs `npm install`;
- `vite.config.ts`: adds the panel's entry to the `input` of the `laravel()` plugin;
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

The root view, `resources/views/alfakit.html`, loads the panel's own entry (`vite("resources/js/alfakit/app.tsx")`, or `app.ts` for Vue and Svelte) instead of your application's, so the panel and the rest of your Inertia application have separate frontends.

The panel signs in `crate::models::User`. If your user model lives elsewhere, change the import in `src/admin/mod.rs`; the type must implement `HasPanelUser` (see [Panels](panels#the-user-type)).

### Vue or Svelte

Without `--renderer`, the installer reads `package.json`: an AlfaKit renderer it already requires, else its Inertia adapter (`@inertiajs/vue3`, `@inertiajs/svelte`, `@inertiajs/react`), else React. The Laravel Rust starter is React only, so for Vue or Svelte pass the option once:

```bash
laravel alfakit:install --renderer=vue       # or --renderer=svelte
```

It adds the renderer, the framework, its Inertia adapter and its Vite plugin (`vue()` or `svelte()`, next to the starter's `react()`) and, for Svelte, a `svelte.config.js`. The entry is `resources/js/alfakit/app.ts`. The panel loads its own entry through its own root view, so the application's React pages keep working beside it. The new Inertia adapter is pinned to the `@inertiajs/core` version the starter installed: two copies of it would give AlfaKit a router the page never started. `alfakit:doctor` checks the setup of the renderer in use, that one included. To switch an installed panel to another renderer, run the installer again with `--force`.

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

`--generate` reads the table's columns, so the `posts` table must exist (create it first: `laravel make:migration create_posts_table`, add the columns to the generated file, then run `laravel migrate`). Open `/admin/login` and sign in. See [Commands](generators) for `--generate` and the other generators.

## 7. Check the setup

```bash
laravel alfakit:doctor
```

The doctor checks the npm packages, stylesheet, entry, root view and Vite input of the renderer in use, that each panel is declared in `src/lib.rs` and routed in `src/routes`, that a user type implements `HasPanelUser`, that each panel has a sign-in page, and that the database is reachable and the `users` table and each resource's table exist. It prints how to fix each failure. `--strict` also fails on warnings (no resource yet, frontend not built).

## Updating

```bash
cargo update -p alfakit
```

moves to the newest `0.2.x` release. While the crate is `0.x`, a minor release (`0.3`) may change the API: read the [changelog](https://github.com/alfasixbh/alfakit-rust/blob/main/CHANGELOG.md) before you change the requirement in `Cargo.toml`. To move from `0.1` to `0.2`, change it to `alfakit = "0.2"`. The installer adds the renderer at `^0.2.14`, the version the crate is tested against.
