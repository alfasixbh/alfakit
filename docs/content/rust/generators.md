---
title: Commands in AlfaKit for Laravel Rust
description: 'Every alfakit console command and its options, from alfakit:install and make:alfakit-resource to alfakit:doctor.'
php: advanced/commands
---

# Commands in AlfaKit for Laravel Rust

The commands come from `alfakit::AlfakitServiceProvider`, registered in `src/app.rs` (see [Installation](installation#3-register-the-commands)). Run them with the `laravel` CLI from the application's root. They write files from the crate's templates and never overwrite an existing file unless you pass `--force`.

| Command                                                   | What it does                               |
| --------------------------------------------------------- | ------------------------------------------ |
| `alfakit:install`                                         | The frontend, a panel and its sign-in page |
| `make:alfakit-panel <id>`                                 | Another panel                              |
| `make:alfakit-resource <Name>`                            | A resource, registered on the panel        |
| `make:alfakit-relation-manager <Resource> <relationship>` | A relation manager (you register it)       |
| `make:alfakit-widget <Name>`                              | A stats widget (you register it)           |
| `make:alfakit-page <Name>`                                | A custom page, registered on the panel     |
| `alfakit:doctor`                                          | Checks the setup                           |

## alfakit:install

```bash
laravel alfakit:install --panel=admin --brand="Acme"
```

| Option           | Default    |                                                                              |
| ---------------- | ---------- | ---------------------------------------------------------------------------- |
| `--renderer=<r>` | detected   | `react`, `vue` or `svelte`; without it, read from `package.json`, else React |
| `--panel=<id>`   | `admin`    | The panel id and module (`src/<id>/mod.rs`)                                  |
| `--path=<path>`  | the id     | The URL path                                                                 |
| `--brand=<name>` | `APP_NAME` | The sidebar name                                                             |
| `--force`        |            | Overwrite existing files (a panel module that already holds a panel is kept) |
| `--no-npm`       |            | Don't run `npm install`                                                      |

Writes the panel entry, stylesheet and root view, adds the renderer (`@alfakit/react`, `@alfakit/vue` or `@alfakit/svelte`) and `tw-animate-css` to `package.json` (for Vue and Svelte also the framework, its Inertia adapter and its Vite plugin), adds the entry to Vite's inputs, writes the panel module (with AlfaKit's own sign-in, password reset and profile pages, and the `HasPanelUser` implementation), and wires `src/lib.rs` and `src/routes/web.rs`. The full list is in [Installation](installation#4-run-the-installer). Running it again changes nothing. `--force` rewrites the entry, stylesheet and root view, but keeps a panel module that already holds a panel, with its registered resources.

## make:alfakit-panel

```bash
laravel make:alfakit-panel team --path=team --brand="Team"
```

Options: `--path`, `--brand`, `--force`. The id must be lower-case letters, digits and underscores, and not one of the application's own modules (`app`, `config`, `http`, `models`, `routes`…). Writes `src/team/mod.rs` and wires it into `src/lib.rs` and `src/routes/web.rs`. Each panel gets its own sign-in, password reset and profile pages (`/team/login`); the `HasPanelUser` implementation is written only once per application.

## make:alfakit-resource

```bash
laravel make:alfakit-resource Post --generate --view
```

| Option              | Default                                       |                                                                       |
| ------------------- | --------------------------------------------- | --------------------------------------------------------------------- |
| `--panel=<id>`      | `admin`                                       | The panel to register it on                                           |
| `--table=<table>`   | the name in snake case, plural (`blog_posts`) | The database table                                                    |
| `--generate`        |                                               | Read the table's columns to write the form, table, filters and source |
| `--soft-deletes`    | when the table has `deleted_at`               | Trashed filter and restore and force-delete bulk actions              |
| `--view`            |                                               | A view page with an infolist                                          |
| `--nested=<Parent>` |                                               | Nest it under a parent resource's records (`/posts/1/comments`)       |
| `--force`           |                                               | Overwrite the file                                                    |

Writes `src/admin/post.rs` with a `PostResource`, adds `mod post;` and `.resource(post::PostResource)` to the panel. With `--generate` (run `laravel migrate` first), each column becomes:

| Column                                                  | Form                                                                                     | Table                                                                      |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| foreign key (`user_id`, or a constraint)                | `Select::make("user_id").relationship("user").searchable().preload()`, plus `belongs_to` | `TextColumn::make("user.name")`, searchable and sortable; a `SelectFilter` |
| boolean (`boolean`, `tinyint(1)`, `is_…`, `has_…`)      | `Toggle`, plus `cast(…, Cast::Boolean)`                                                  | `IconColumn::make(…).boolean()`, a `TernaryFilter`                         |
| `json`, `jsonb`                                         | `KeyValue`, plus `cast(…, Cast::Json)`                                                   | not listed (see below)                                                     |
| text named `body`, `content`, `…_html`                  | `RichEditor`                                                                             | not listed (see below); tags stripped when listed                          |
| other text                                              | `Textarea`                                                                               | not listed (see below)                                                     |
| `date`                                                  | `DatePicker`, plus `cast(…, Cast::Date)`                                                 | `date()`, sortable                                                         |
| `datetime`, `timestamp`                                 | `DateTimePicker`                                                                         | `date_time()`, sortable (`created_at`/`updated_at` hidden until toggled)   |
| `time`                                                  | `TimePicker`                                                                             | searchable                                                                 |
| integer                                                 | `TextInput::make(…).integer()`                                                           | `numeric()`, sortable                                                      |
| decimal, float                                          | `TextInput::make(…).numeric()`                                                           | `numeric()`, sortable                                                      |
| string named `…email…` / `…_url`                        | `TextInput` with `email()` / `url()`                                                     | searchable                                                                 |
| string named like an image (`avatar`, `photo`, `logo`…) | `FileUpload::make(…).image()`                                                            | `ImageColumn`                                                              |
| string named `…color…` / `…colour…`                     | `ColorPicker`                                                                            | `ColorColumn`                                                              |
| other string                                            | `TextInput::make(…).max_length(n)`                                                       | searchable (sortable for `name`, `title`, `email`, `slug`)                 |
| `deleted_at`                                            | `soft_deletes()` on the source                                                           | `TrashedFilter`, restore and force-delete bulk actions                     |

With `--view`, the infolist gets the matching entries (`IconEntry::boolean()`, `KeyValueEntry`, `TextEntry::html(true)` for rich text, `ImageEntry`, `ColorEntry`, `date()`, `date_time()`, `numeric()`). Non-null columns get `required()` and literal defaults `default(…)`. Long text and JSON stay out of the table, unless nothing else would show: then the first text column is listed, limited to 50 characters (rich text without its tags, through `alfakit::html::strip_tags`). Password columns, `created_at`, `updated_at`, `deleted_at`, `remember_token` and `email_verified_at` are not edited. The record title attribute is the first of `name`, `title`, `label`, `full_name`, `email`, `subject`, `slug`, `code`. The generated file imports the fields the prelude leaves out.

Image uploads are generated with `.disk("public")`, the disk the `ImageColumn` and `ImageEntry` read from (`/storage/<path>`; see [File uploads](forms#file-uploads)). On a resource's form, text, email and URL columns with a single-column unique index get `.unique(table, column)` (see [Unique values](forms#unique-values)); `make:alfakit-relation-manager`, whose forms are modals, doesn't write it.

Not generated, unlike PHP: enum selects (Laravel Rust has no model casts or enums to read) and the date range filter. SQLite reports JSON columns as `text`, so they get a `Textarea` there; MariaDB's `json` columns (`longtext` with a `json_valid()` check) are read as JSON.

## make:alfakit-relation-manager

```bash
laravel make:alfakit-relation-manager Post comments --table=comments --foreign-key=post_id
```

Options: `--table` (default: the relationship), `--foreign-key` (default: `post_id` for `Post`), `--panel`, `--force`. Writes a has-many manager (for belongs-to-many, write it by hand as in [Relation managers](relation-managers)) in `src/admin/post_comments.rs` with a `manager()` function, its form and table read from the related table when it exists. Then, as the command prints: add `mod post_comments;` to the panel module, declare `.has_many("comments", TableSource::new("comments"), "post_id")` on the resource's source, and return `vec![super::post_comments::manager()]` from `fn relations`.

## make:alfakit-widget

```bash
laravel make:alfakit-widget StatsOverview
```

Options: `--panel`, `--force`. Writes `src/admin/stats_overview.rs` with a `widget()` function returning a `StatsOverviewWidget`. Add `mod stats_overview;` to the panel module and show it on the dashboard (`Dashboard::new().widgets(vec![Arc::new(stats_overview::widget())])`) or in a resource's `header_widgets()`.

## make:alfakit-page

```bash
laravel make:alfakit-page Reports
```

Options: `--panel`, `--force`. Writes `src/admin/reports.rs` with a `ReportsPage` implementing `alfakit::pages::Page`, and registers it: `mod reports;` and `.page(reports::ReportsPage)` in the panel module. See [Custom pages](resources#custom-pages).

## alfakit:doctor

```bash
laravel alfakit:doctor
laravel alfakit:doctor --strict
```

Checks the frontend of the renderer in use (npm packages installed, a single `@inertiajs/core`, stylesheet imports, entry calls `createAlfakit()`, root view, Vite input, a built frontend), each panel (declared in `src/lib.rs`, routed, has a resource, has a sign-in page, its root view exists), a `HasPanelUser` implementation, and that the database is reachable and the `users`, `sessions` (with the database session driver) and resource tables exist. Each failure says how to fix it. Exits non-zero on errors; `--strict` also on warnings (no resource yet, frontend not built).

The PHP package has more commands (for example `make:alfakit-user`, `make:alfakit-theme`, `make:alfakit-exporter`, `alfakit:upgrade`, the frontend component generators); they are not ported. See the [PHP commands page](../advanced/commands). The crate's API reference is on [docs.rs](https://docs.rs/alfakit).
