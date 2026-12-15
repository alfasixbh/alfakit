---
title: Generators in AlfaKit for Laravel Go
description: 'Every AlfaKit for Laravel Go console command and its options, from alfakit:install and make:alfakit-resource to make:alfakit-user and alfakit:doctor.'
php: advanced/commands
---

# Generators in AlfaKit for Laravel Go

The commands come from `alfakit.Package()`, listed in `bootstrap/app.go` (see [Installation](installation#3-register-the-commands)). Run them from the application's root with `laravel <command>`, or with `./app <command>` from a built binary. They write files from the module's templates and never overwrite an existing file unless you pass `--force`. Every Go file they write or change is gofmt-formatted and keeps the application compiling, and running a command again changes nothing. The code they write uses the module's [API](https://pkg.go.dev/github.com/alfasixbh/alfakit-go).

| Command                                                   | What it does                                              |
| --------------------------------------------------------- | --------------------------------------------------------- |
| `alfakit:install`                                         | The frontend and a panel with its sign-in page            |
| `make:alfakit-panel <id>`                                 | Another panel, with its own sign-in page                  |
| `make:alfakit-resource <Name>`                            | A resource, registered on the panel                       |
| `make:alfakit-relation-manager <Resource> <relationship>` | A relation manager, added to the resource's `Relations()` |
| `make:alfakit-page <Name>`                                | A custom page, registered on the panel                    |
| `make:alfakit-widget <Name>`                              | A stats widget, on the panel's dashboard                  |
| `make:alfakit-user`                                       | A user who can sign in                                    |
| `alfakit:doctor`                                          | Checks the setup                                          |

## alfakit:install

```bash
laravel alfakit:install --panel=admin --brand="Acme"
```

| Option           | Default    |                                                                                                           |
| ---------------- | ---------- | --------------------------------------------------------------------------------------------------------- |
| `--renderer=<r>` | detected   | `react`, `vue` or `svelte`; without it, the installed renderer, else read from `package.json`, else React |
| `--panel=<id>`   | `admin`    | The panel id and Go package (`admin/admin.go`)                                                            |
| `--path=<path>`  | the id     | The URL path                                                                                              |
| `--brand=<name>` | `APP_NAME` | The sidebar name                                                                                          |
| `--force`        |            | Overwrite existing files (a panel that exists is kept)                                                    |
| `--no-npm`       |            | Don't run `npm install`                                                                                   |

Writes the panel entry, stylesheet and root view, adds the renderer (`@alfakit/react`, `@alfakit/vue` or `@alfakit/svelte`) and `tw-animate-css` to `package.json` (for Vue and Svelte also the framework, its Inertia adapter and its Vite plugin), adds the entry to Vite's inputs, writes the panel (`admin/admin.go`) and `models/panel_user.go`, and calls the panel's `Routes` in `routes/web.go`. The full list is in [Installation](installation#4-run-the-installer). Switching an installed panel to another renderer needs `--force`.

## make:alfakit-panel

```bash
laravel make:alfakit-panel team --path=team --brand="Team"
```

Options: `--path`, `--brand`, `--force`. The id must be lower-case letters and digits, starting with a letter, and not one of the application's own packages (`app`, `bootstrap`, `models`, `routes`, `resources`…). Writes `team/team.go` with its own sign-in page (`/team/login`) and registers its routes. A second panel that turns on password reset or email verification needs its own route names (see [Panels](panels#several-panels)).

## make:alfakit-resource

```bash
laravel make:alfakit-resource Post --generate --view
```

| Option              | Default                                            |                                                                 |
| ------------------- | -------------------------------------------------- | --------------------------------------------------------------- |
| `--panel=<id>`      | `admin`                                            | The panel to register it on                                     |
| `--table=<table>`   | the name in snake case, plural (`blog_posts`)      | The database table                                              |
| `--generate`        |                                                    | Read the table's columns to write the form, table and infolist  |
| `--view`            |                                                    | A view page with an infolist                                    |
| `--soft-deletes`    | with `--generate`: when the table has `deleted_at` | Trashed filter and restore and force-delete bulk actions        |
| `--nested=<Parent>` |                                                    | Nest it under a parent resource's records (`/posts/1/comments`) |
| `--force`           |                                                    | Overwrite the file                                              |

Writes `admin/post_resource.go` with a `PostResource` and its `postSource`, and adds `Resource(PostResource{})` to the panel. With `--nested=Post` it also gets a `Parent()` and the parent's source gets a `HasMany` relationship. With `--generate` (run `laravel migrate` first; a missing table is an error), each column becomes:

| Column                                                               | Form                                                                                                               | Table                                                                          | Infolist                        |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ | ------------------------------- |
| foreign key with a related table (`category_id`)                     | `NewSelect("category_id").Relationship("category", "name").Searchable().Preload()`, plus `BelongsTo` on the source | `NewTextColumn("category.name")`, searchable and sortable; a `NewSelectFilter` | `NewTextEntry("category.name")` |
| boolean (`boolean`, `tinyint(1)`, `is_…`, `has_…`, `can_…`)          | `NewToggle`, plus `Cast(…, CastBoolean)` on the source                                                             | `NewIconColumn(…).Boolean()`, a `NewTernaryFilter`                             | `NewIconEntry(…).Boolean()`     |
| `json`, `jsonb`                                                      | `NewKeyValue`, plus `Cast(…, CastJSON)` on the source                                                              | not listed (see below)                                                         | `NewKeyValueEntry`              |
| text named `body`, `content` or `…_html`                             | `NewRichEditor`                                                                                                    | not listed (see below); tags stripped when listed                              | `NewTextEntry(…).HTML()`        |
| other text                                                           | `NewTextarea`                                                                                                      | not listed (see below)                                                         | text                            |
| date, date-time, time                                                | `NewDatePicker`, `NewDateTimePicker`, `NewTimePicker`                                                              | `Date()`, `DateTime()`, `Time()`, sortable                                     | `Date()`, `DateTime()`          |
| integer, decimal                                                     | `NewTextInput(…).Integer()` / `.Numeric()`                                                                         | `Numeric().Sortable()`                                                         | `Numeric()`                     |
| email, URL (`…_url`, `website`, `link`)                              | `NewTextInput(…).Email()` / `.URL()`                                                                               | searchable text                                                                | text                            |
| colour (`…color…`, `…colour…`)                                       | `NewColorPicker`                                                                                                   | `NewColorColumn`                                                               | `NewColorEntry`                 |
| image (`…image…`, `avatar`, `photo`, `logo`, `picture`, `thumbnail`) | `NewFileUpload(…).Image()`                                                                                         | `NewImageColumn`                                                               | `NewImageEntry`                 |
| other string                                                         | `NewTextInput(…).MaxLength(n)` (255 without a length)                                                              | searchable (sortable for `name`, `title`, `email`, `slug`)                     | text                            |
| `deleted_at`                                                         | `SoftDeletes()` on the source                                                                                      | `NewTrashedFilter`, restore and force-delete bulk actions                      |                                 |

Keys, password columns, `created_at`, `updated_at`, `deleted_at`, `remember_token` and `email_verified_at` are not edited; `created_at` and `updated_at` are hidden table columns by default. Every non-nullable column is `Required()`, with the column's literal default as `Default(…)`. Long text and JSON stay out of the table, unless nothing else would show: then the first text column is listed with `Limit(50)` (rich text without its tags, through `alfakit.StripTagsState`). A table without `created_at` and `updated_at` gets `WithoutTimestamps()` on its source, and the related source of a relation manager or nested resource gets the same casts. The record title attribute is the first of `name`, `title`, `label`, `full_name`, `email`, `subject`, `slug` and `code`. SQLite stores JSON as text, so a JSON column gets a `NewTextarea` there; MariaDB's JSON columns (`longtext` with a `json_valid` check) are read as JSON. Without `--generate` the form, table and infolist hold commented examples to fill in.

The generated resource is a starting point. Integer, email and text columns with a single-column unique index get `.Unique(table, column)` (see [Unique values](forms#unique-values)), and image uploads are written as `.Image().Disk("public")`, the disk the image column and entry read from (see [File uploads](forms#file-uploads)). A decimal column becomes a numeric input, not a `NewMoneyInput`; see [Money](forms#money) for prices.

## make:alfakit-relation-manager

```bash
laravel make:alfakit-relation-manager Post comments --table=comments --foreign-key=post_id
```

Options: `--table` (default: the relationship in snake case), `--foreign-key` (default: `post_id` for `Post`), `--panel`, `--force`. Writes `admin/post_comments_relation_manager.go` with a `postCommentsRelationManager()` function, its form and table read from the related table, declares `HasMany("comments", alfakit.NewTableSource("comments"), "post_id")` on the resource's source and returns the manager from the resource's `Relations()`. If the resource already has a `Relations` method elsewhere, the command says to add the manager to it. The manager shows under the record's edit page.

## make:alfakit-page

```bash
laravel make:alfakit-page Reports
```

Options: `--panel`, `--force`. Writes `admin/reports_page.go` with a `ReportsPage` (slug `reports`, a section of content) and adds `Page(ReportsPage{})` to the panel. See [Panels](panels#pages-and-resources).

## make:alfakit-widget

```bash
laravel make:alfakit-widget StatsOverview
```

Options: `--panel`, `--force`. Writes `admin/stats_overview_widget.go` with a `statsOverviewWidget()` function returning a `*alfakit.StatsOverviewWidget` (a count of users to start from) and puts it on the dashboard with `Dashboard(alfakit.NewDashboard().Widgets(statsOverviewWidget()))`. If the panel already sets its own dashboard, the command says to add the widget to its `Widgets(…)` instead. See [Widgets](widgets).

## make:alfakit-user

```bash
laravel make:alfakit-user
ALFAKIT_USER_PASSWORD=secret laravel make:alfakit-user --name="Ada Admin" --email=admin@example.com
```

Options: `--name`, `--email`, `--password` (or the `ALFAKIT_USER_PASSWORD` environment variable); missing values are asked. Inserts a row into `users` with a hashed password, refuses an email that is already taken, and sets `email_verified_at` when the column exists, so the user can sign in to a panel with `EmailVerification()` too.

## alfakit:doctor

```bash
laravel alfakit:doctor
laravel alfakit:doctor --strict
```

Checks the frontend of the renderer in use (npm packages installed, stylesheet imports, entry calls `createAlfakit()`, root view, Vite input, a built frontend), that `bootstrap/app.go` lists `alfakit.Package()`, each panel (routes registered, has a resource, page or dashboard, its root view exists), that `models.User` implements `PanelUser` and `auth.Authenticatable`, and that the database is reachable and the `users`, `sessions` (with the database session driver) and resource tables exist. Each failure says how to fix it. Exits non-zero on errors; `--strict` also on warnings.

The PHP package has more commands (for example `make:alfakit-theme`, `make:alfakit-exporter`, `alfakit:upgrade`, the setup wizard and the frontend component generators); they are not ported. See the [PHP commands page](../advanced/commands).
