---
title: Install AlfaKit for Laravel Go
description: 'Add the AlfaKit Go module (v0.2.5) to a Laravel Go application, run alfakit:install, create a user and serve your first admin panel.'
php: getting-started/installation
---

# Install AlfaKit for Laravel Go

## Requirements

- Go 1.27 or newer, with `go` on your `PATH` (`go version`)
- The Laravel CLI, which creates Laravel Go applications (see [step 1](#1-create-an-application))
- Laravel Go 0.3 (`go.laravel.com v0.3.0`), which `laravel new --go` sets up
- Node and npm, for the frontend build
- SQLite, PostgreSQL, MySQL or MariaDB, as your application already uses (see [Databases](#databases))

The installer sets up `@alfakit/react` by default, or `@alfakit/vue` or `@alfakit/svelte` with `--renderer` (see [Vue or Svelte](#vue-or-svelte)).

## 1. Create an application

`laravel new --go` needs the **Laravel CLI**, not the PHP Laravel Installer (`laravel/installer` 5.x) that Composer and Laravel Herd install, which does not know the `--go` option. Install the CLI as [Laravel Go's installation guide](https://laravel.com/go/docs/installation) says:

```bash
curl -fsSL https://laravel.com/install.sh | sh    # macOS and Linux
```

On Windows, run `powershell -ExecutionPolicy Bypass -c "irm https://laravel.com/install.ps1 | iex"` in PowerShell. The installer puts `laravel` in `~/.laravel/bin` and adds it to your `PATH`; open a new terminal and check which `laravel` you get:

```bash
laravel --version   # must print "Laravel CLI …"
```

If it prints another installer's version, Herd's or Composer's `laravel` comes first on your `PATH` (`which -a laravel` lists them): move the `~/.laravel/bin` line in your shell profile below theirs, or remove the old installer with `composer global remove laravel/installer`. Then create the application:

```bash
laravel new my-app --go
cd my-app
```

The starter uses PostgreSQL. To use SQLite instead, change the driver in `bootstrap/app.go` (import `go.laravel.com/db/sqlite` instead of `go.laravel.com/db/postgres`, and use `sqlite.Driver` instead of `postgres.Driver`) and point `.env` at a file:

```ini
DATABASE_URL=sqlite:storage/database.sqlite
```

Then run `go mod tidy` so `go.mod` lists the SQLite driver's packages; until then every `go build` and `laravel` command stops with "updates to go.mod needed".

### Databases

SQLite, PostgreSQL, MySQL and MariaDB work; CI runs the module's tests on PostgreSQL 17, MySQL 8 and MariaDB 11, and the browser walkthroughs on SQLite, PostgreSQL 17 and MySQL 8. Register the driver your `DATABASE_URL` names in `bootstrap/app.go`: `sqlite.Driver`, `postgres.Driver` or `mysql.Driver`, which also opens `mariadb://` URLs. Table search ignores case on every database. SQLite stores JSON as text, so `make:alfakit-resource --generate` sees a JSON column only on the other databases (a `KeyValue` there, a `Textarea` on SQLite).

## 2. Add the module

```bash
go get github.com/alfasixbh/alfakit-go@v0.2.5
```

The package name is `alfakit`; import it under that name:

```go
import alfakit "github.com/alfasixbh/alfakit-go"
```

## 3. Register the commands

AlfaKit's commands come from a Laravel Go package. List it in `bootstrap/app.go`:

```go
import alfakit "github.com/alfasixbh/alfakit-go"

return laravel.Options{
	Packages: []laravel.Package{alfakit.Package()},
	// Web, Migrations, … as before
}
```

This gives the application `alfakit:install`, `alfakit:doctor`, `make:alfakit-user` and the other `make:alfakit-*` generators (`laravel list` shows them). Run them with `laravel <command>`, or build the binary (`go build -o app .`) and run `./app <command>`. Adding the module and the package are the only manual steps.

## 4. Run the installer

```bash
laravel alfakit:install
```

| Option           | Default    | What it does                                                     |
| ---------------- | ---------- | ---------------------------------------------------------------- |
| `--renderer=<r>` | detected   | `react`, `vue` or `svelte` (see [Vue or Svelte](#vue-or-svelte)) |
| `--panel=<id>`   | `admin`    | The panel id, also its Go package (`admin/admin.go`)             |
| `--path=<path>`  | the id     | The panel's URL path                                             |
| `--brand=<name>` | `APP_NAME` | The name in the sidebar                                          |
| `--force`        | off        | Overwrite files that already exist (a panel is kept)             |
| `--no-npm`       | off        | Don't run `npm install`                                          |

It writes:

| File                            | What it is                                                                                                   |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `resources/js/alfakit/app.tsx`  | The panel's frontend entry (`app.ts` for Vue and Svelte): calls `createAlfakit()` and imports the stylesheet |
| `resources/css/alfakit.css`     | Tailwind, `tw-animate-css` and the renderer's `styles.css`, with `@source` lines for AlfaKit's components    |
| `resources/views/alfakit.html`  | The panel's root view, with the page's `lang` and `dir` and a CSRF meta tag                                  |
| `admin/admin.go`                | The panel, with AlfaKit's own sign-in page                                                                   |
| `models/panel_user.go`          | The `PanelUser` method of `models.User` (see [The user type](#the-user-type))                                |
| `resources/js/alfakit/env.d.ts` | Vue only: declares `*.vue` modules, so the starter's `npm run check` passes                                  |

and changes:

- `package.json`: adds `@alfakit/react` (`^0.2.14`, or `@alfakit/vue` / `@alfakit/svelte` with the packages listed under [Vue or Svelte](#vue-or-svelte)) and `tw-animate-css`, then runs `npm install`;
- `vite.config.ts`: adds the panel's entry to the `input` of the `laravel()` plugin;
- `routes/web.go`: imports the panel's package and calls `admin.Panel.Routes(route)`.

Every Go file it writes or changes is gofmt-formatted and keeps the application compiling. Running it again changes nothing. The generated panel:

```go
// Panel is the /admin panel; routes/web.go registers its routes.
var Panel = alfakit.NewPanel[models.User]("admin").
	Brand("My App").
	RootView("alfakit").
	ErrorPage("Error").
	Login()
```

`Login()` adds AlfaKit's sign-in page at `/admin/login`; `ErrorPage("Error")` (written when the application has `resources/js/pages/Error.tsx`) renders 403 and 404 responses with that Inertia page. The React entry loads `../pages/Error` lazily (`lazy(() => import('../pages/Error'))`), so the page stays in the Vite manifest for the application's own 404s; `alfakit:doctor` warns when the built manifest lacks it. Without a page of your own, the renderer's built-in error page (`AlfakitErrorPage`, from `@alfakit/*` 0.2.20: the status, the message and a link back to the dashboard) is used. `Routes` adds the panel's pages and its internal endpoints (`/admin/_alfakit/*`), uses the panel's own Inertia middleware on them and sends guests to the sign-in page. The root view loads the panel's own entry, so the panel and the rest of your Inertia application have separate frontends. Turn on registration, password reset, email verification and the profile page in [Authentication](authentication).

### Vue or Svelte

Laravel Go's starter kit is React's (`laravel new --go` has no Vue or Svelte kit), but the panels can be drawn by `@alfakit/vue` or `@alfakit/svelte`, beside the application's own React pages:

```bash
laravel alfakit:install --renderer=vue       # or --renderer=svelte
```

For Vue it adds `@alfakit/vue`, `vue`, `@inertiajs/vue3` and `@vitejs/plugin-vue` (with `vue()` in `vite.config.ts`); for Svelte `@alfakit/svelte`, `svelte`, `@inertiajs/svelte` and `@sveltejs/vite-plugin-svelte` (with `svelte()`, and a `svelte.config.js` that preprocesses TypeScript). The panel's entry is `resources/js/alfakit/app.ts`. The installer also writes `resources/js/pages/Error.vue` (or `.svelte`), the panels' error page for 403 and 404 responses, beside the starter's `Error.tsx`. Without `--renderer` the installer keeps the renderer already installed, else picks it from `package.json` (`@inertiajs/vue3`, `@inertiajs/svelte`, else React). Switching an installed panel to another renderer needs `--force`; the installer then names the old renderer's entry (such as `resources/js/alfakit/app.tsx`) for you to delete with its Vite input; `alfakit:doctor` checks the chosen renderer's setup.

## The user type

A panel is typed by your user model. The pointer to the model must implement `alfakit.HasPanelUser`, which says how the panel shows and identifies the user; the installer writes it in `models/panel_user.go` for the starter's `User`:

```go
// PanelUser is how AlfaKit's panels show the user.
func (u *User) PanelUser() alfakit.PanelUser {
	return alfakit.PanelUser{Key: u.ID, Name: u.Name, Email: u.Email}
}
```

When `User` has an `EmailVerifiedAt *time.Time` field, the file also gets `HasVerifiedEmail` and `EmailForVerification`, for panels with `EmailVerification()`. `PanelUser` also has `Avatar` (an image URL) and `PreferredLocale` fields. The user type must implement Laravel Go 0.3's `auth.Authenticatable` (`AuthIdentifier`, `AuthPassword`, `AuthRememberToken`), as the starter's does.

## 5. Migrate and create a user

```bash
laravel migrate
laravel make:alfakit-user
```

AlfaKit has no tables of its own; it needs the starter's `users` table (and `sessions` with the database session driver), plus the tables your resources read. `make:alfakit-user` asks for a name, email and password, or takes them as options:

```bash
ALFAKIT_USER_PASSWORD=secret laravel make:alfakit-user --name="Ada Admin" --email=admin@example.com
```

For the notifications bell, create a migration with `laravel make:migration create_notifications_table` and make its function call `alfakit.CreateNotificationsTable(ctx)`, which creates Laravel's `notifications` table (see [Actions](actions#notifications)):

```go
// database/migrations/<time>_create_notifications_table.go
package migrations

import (
	"context"

	alfakit "github.com/alfasixbh/alfakit-go"
)

func createNotificationsTable(ctx context.Context) error {
	return alfakit.CreateNotificationsTable(ctx)
}
```

## 6. Add a resource, build and sign in

`make:alfakit-resource --generate` reads a table's columns, so create the table first:

```bash
laravel make:migration create_posts_table
```

This writes `database/migrations/<time>_create_posts_table.go` and adds it to the `All` list in `database/migrations/migrations.go`, which `laravel migrate` runs. Give the table its columns with Laravel Go's schema builder:

```go
package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createPostsTable(ctx context.Context) error {
	return schema.Create(ctx, "posts", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("user_id").Constrained() // references users.id
		table.String("title")
		table.Text("body").Nullable()
		table.Boolean("is_published").Default(false)
		table.Decimal("price", 10, 2).Default(0)
		table.Timestamps()
		table.SoftDeletes()
	})
}
```

Other column types include `Integer`, `Date`, `Timestamp` and `JSON`; Laravel Go's Migrations guide lists them all. Then migrate, generate the resource, build and serve:

```bash
laravel migrate
laravel make:alfakit-resource Post --generate
npm run build        # or npm run dev while you work
laravel serve --host 127.0.0.1 --port 8000
```

`laravel serve` listens on `127.0.0.1:8000` unless you pass `--host` and `--port`. Keep `APP_URL` in `.env` on the same address (`APP_URL=http://127.0.0.1:8000`): links in emails, uploaded file URLs and redirects are built from it. Open `/admin/login` and sign in with the user you created. See [Generators](generators) for `--generate` and the other commands. Every Go type and method is in the [API reference](https://pkg.go.dev/github.com/alfasixbh/alfakit-go).

## 7. Check the setup

```bash
laravel alfakit:doctor
```

The doctor checks the npm packages, stylesheet, entry, root view, Vite input and plugin and built frontend of the renderer in use, that `bootstrap/app.go` lists `alfakit.Package()`, that each panel's routes are registered and it has a resource, page or dashboard, that `models.User` implements `PanelUser` and `auth.Authenticatable`, and that the database is reachable and the `users` table and each resource's table exist. It prints how to fix each failure. `--strict` also fails on warnings.

## Updating

```bash
go get github.com/alfasixbh/alfakit-go@latest
```

While the module is `v0.x`, a minor release (such as v0.2.0) may change the API: read the [changelog](https://github.com/alfasixbh/alfakit-go/blob/main/CHANGELOG.md) first. The installer adds the renderer at `^0.2.14`, the version the module is tested against.

After an update, run `laravel alfakit:doctor`. Applications installed with v0.2.3 or earlier may get two warnings:

- The React entry imports `../pages/Error` statically, which drops the page from the Vite manifest (the application's own 404s then show the plain error page). Run `laravel alfakit:install --force` (it rewrites the entry, overwriting your changes to it) or change the import to `lazy(() => import('../pages/Error'))` inside a `Suspense` yourself, then `npm run build`.
- A Vue panel has no `resources/js/alfakit/env.d.ts`, so `npm run check` fails with `Cannot find module '../pages/Error.vue'`. `laravel alfakit:install --force` writes it, or add a file declaring `*.vue` modules.
