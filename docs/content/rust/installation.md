---
title: Installing AlfaKit for Laravel Rust
description: 'Add the alfakit crate to a Laravel Rust application, run alfakit:install, migrate and sign in to your first panel.'
php: getting-started/installation
---

# Installing AlfaKit for Laravel Rust

## Requirements

- Rust 1.99 or newer (the crate uses edition 2024)
- The Laravel installer with Laravel Rust support (`laravel new my-app --rust`) and Laravel Rust 0.2 (the crate requires `laravel-rust` 0.2, so keep your application on 0.2)
- Node and npm, for the frontend build
- SQLite, PostgreSQL or MySQL, as your application already uses

The installer sets up the React renderer (`@alfakit/react`) in the starter's Vite build. It does not set up `@alfakit/vue` or `@alfakit/svelte`, and the port has not been tested with them.

## 1. Create an application

```bash
laravel new my-app --rust
cd my-app
```

## 2. Add the crate

The crate is not on crates.io yet. Add it from GitHub in `Cargo.toml`:

```toml
[dependencies]
laravel-rust = { version = "0.2", features = ["database-sqlite"] }
alfakit = { git = "https://github.com/alfasixbh/alfakit-rust" }
```

The database driver is chosen on `laravel-rust`, as your application already does (`database-sqlite`, `database-postgres` or `database-mysql`); the crate picks it up from there. Its own `sqlite`, `postgres` and `mysql` features only forward to those and are needed only to build the crate on its own.

## 3. Register the commands

AlfaKit's commands come from a service provider. Add it in `src/app.rs`:

```rust
Application::configure()
    .with_providers(|providers| {
        providers.add(alfakit::AlfakitServiceProvider);
    })
    // .with_migrations(…), .with_auth(…), .with_routing(…) as before
```

This gives the application `alfakit:install`, `alfakit:doctor` and the `make:alfakit-*` generators.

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

| File                                   | What it is                                                                                                |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `resources/js/alfakit/app.tsx`         | The panel's frontend entry: calls `createAlfakit()` and imports the stylesheet                            |
| `resources/css/alfakit.css`            | Tailwind, `tw-animate-css` and `@alfakit/react/styles.css`, with `@source` lines for AlfaKit's components |
| `resources/views/alfakit.html`         | The panel's root view                                                                                     |
| `resources/js/pages/Alfakit/Login.tsx` | A sign-in page, a React page of your application                                                          |
| `src/admin/mod.rs`                     | The panel, and `impl HasPanelUser for User`                                                               |
| `src/admin/auth.rs`                    | `GET` and `POST /admin/login`                                                                             |

and changes:

- `package.json`: adds `@alfakit/react` (`^0.2.13`) and `tw-animate-css`, then runs `npm install`;
- `vite.config.ts`: adds `resources/js/alfakit/app.tsx` to the `input` of the `laravel()` plugin;
- `src/lib.rs`: `pub mod admin;`;
- `src/routes/web.rs`: `crate::admin::routes(route);`, before the fallback route.

Running it again changes nothing. The generated panel:

```rust
pub fn routes(route: &mut Router) {
    auth::routes(route);

    Panel::<User>::new("admin")
        .path("admin")
        .brand("My App")
        .root_view("alfakit")
        .login_url("/admin/login")
        .routes(route);
}
```

The root view, `resources/views/alfakit.html`, loads the panel's own entry (`vite("resources/js/alfakit/app.tsx")`) instead of your application's, so the panel and the rest of your Inertia application have separate frontends.

The panel signs in `crate::models::User`. If your user model lives elsewhere, change the import in `src/admin/mod.rs` and `src/admin/auth.rs`; the type must implement `HasPanelUser` (see [Panels](panels#the-user-type)).

## 5. Migrate and create a user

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

Open `/admin/login`. After signing in, `/admin` redirects to the first resource. See [Commands](generators) for `--generate` and the other generators.

## 7. Check the setup

```bash
laravel alfakit:doctor
```

The doctor checks the npm packages, stylesheet, entry, root view and Vite input, that each panel is declared in `src/lib.rs` and routed in `src/routes`, that a user type implements `HasPanelUser`, that a sign-in page exists, and that the `users` table and each resource's table exist. It prints how to fix each failure. `--strict` also fails on warnings (no resource yet, frontend not built).

## Updating

Run `cargo update -p alfakit` to move to the latest commit, or pin one with `rev = "<sha>"` in the Git dependency. The installer adds `@alfakit/react` at `^0.2.13`, the renderer version the port is tested against.
