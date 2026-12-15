---
title: Laravel Rust feature parity with AlfaKit for PHP
description: Which AlfaKit features the Laravel Rust crate has ported, which are partial, how it differs from PHP, and what is not ported yet.
---

# Laravel Rust feature parity with AlfaKit for PHP

This page reflects the `alfakit` crate **0.2.4** (15 December 2026), for Laravel Rust 0.3, and is kept in step with the crate's `PORTING.md`.

The renderer is unchanged: the crate sends the same schema contract as the PHP package, checked against golden JSON fixtures exported from it, so `@alfakit/react`, `@alfakit/vue` and `@alfakit/svelte` draw both.

## By area

| Area                                            | Status  | Notes                                                                                                                                |
| ----------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Resources: list, create, edit, view, delete     | Ported  | Records come from a data source instead of Eloquent                                                                                  |
| Authorization                                   | Ported  | `Resource::can()` per ability instead of policies                                                                                    |
| Nested resources                                | Ported  | `parent()` with a has-many relationship                                                                                              |
| Relation managers                               | Ported  | Has-many and belongs-to-many; edit page only                                                                                         |
| Tables                                          | Ported  | 8 column types, filters, search, sort, pagination, grouping, summaries, bulk actions, editable columns                               |
| Actions and modals                              | Ported  | Prebuilt record and bulk actions, forms, confirmation, password confirmation, rate limits, downloads                                 |
| Notifications                                   | Ported  | Toasts and database notifications (the bell polls)                                                                                   |
| Layout components                               | Ported  | Section, Grid, Tabs, Wizard, Fieldset, Flex, Callout, EmptyState and more                                                            |
| Infolists                                       | Ported  | 8 entry types, view page                                                                                                             |
| Widgets and dashboard                           | Ported  | Stats, chart, table and custom widgets, dashboard filters, lazy loading, polling                                                     |
| Panel configuration                             | Ported  | Themes, colours, fonts, layout, navigation groups and items, user menu, several panels                                               |
| Custom pages                                    | Ported  | The `Page` trait and `Panel::page()`                                                                                                 |
| Global search and command palette               | Ported  |                                                                                                                                      |
| Authentication                                  | Partial | Sign-in (with throttling), registration, password reset, profile; no multi-factor authentication or email verification               |
| Languages and RTL                               | Ported  | 13 language packs, switcher, RTL; server text, dates and validation messages in the request's language; number formats for 5 locales |
| Commands                                        | Partial | Install, panel, resource (with `--generate`), relation manager, widget, page, doctor; most PHP commands are missing                  |
| Form fields                                     | Partial | 25 field types, including repeaters, builders, uploads and rich editors; no `ModalTableSelect` or `MorphToSelect`                    |
| Frontends                                       | Ported  | React, Vue and Svelte (`alfakit:install --renderer`); every browser test runs against each in CI                                     |
| Databases                                       | Ported  | SQLite, PostgreSQL, MySQL and MariaDB (MariaDB through a `mariadb://` URL)                                                           |
| Multi-factor authentication, email verification | Not yet |                                                                                                                                      |
| Multi-tenancy                                   | Not yet |                                                                                                                                      |
| Import and export                               | Not yet |                                                                                                                                      |
| Plugins                                         | Not yet |                                                                                                                                      |
| Clusters                                        | Not yet |                                                                                                                                      |
| Real-time broadcasting                          | Not yet | The notifications bell polls                                                                                                         |

## Known divergences

These are deliberate or structural:

- **Data sources, not models.** A resource reads and writes through a `DataSource`, usually a `TableSource` over one table. Relationships (`belongs_to`, `has_many`, `belongs_to_many`) are declared on the source, and only declared names reach SQL. Relationship aggregates (`counts()`, `sum()`) are not ported: return them from your source as attributes.
- **Rust names and closures.** Methods are snake_case (`max_length`, `date_time`). Closures receive what they need as arguments (`&Scope`, `&Record`, `&mut StateUpdate`, `ActionCall`) instead of PHP's injected `$record`, `$get` and `$set`. Schemas are built per request from the `Scope`.
- **Option arguments.** Where PHP has optional parameters, Rust takes an `Option`: `TextEntry::date_time(None)`, `money(Some("EUR"))`. Some column and entry methods differ (`TextColumn::date_time()` takes no format).
- **Enums.** PHP enums become `EnumCase::new(value, label)` with a colour and icon.
- **Visibility by operation.** On fields, `visible_on()` and `hidden_on()` take one `Operation`; on layout components and entries, a list.
- **Validation.** Rules are Laravel Rust's (`rule(|| Rule::…)`). Messages are Laravel's in the request's language, from the Laravel Lang lines the crate embeds (`validation::validate_in`; `validation::validate` is English), and name the field by its label. Rules Laravel Lang has no line for (`after_today`, `before_today`, `today_or_after`, `today_or_before`, `allowed_keys`, `required_keys`, password strength) and rules with their own message keep Laravel Rust's or AlfaKit's text; the `attributes` and `custom` lines are not used. `unique(table, column)` ignores the edited record on edit pages only, not in action modals (see [Unique values](forms#unique-values)).
- **Databases.** Without Eloquent's casts, booleans, JSON and MySQL's `date` columns need `Cast::Boolean`, `Cast::Json` and `Cast::Date` on the source. Dates, times, timestamps and decimals read as text on every database. PostgreSQL sorts `null` last, as in PHP. MariaDB needs a `mariadb://` URL: with `mysql://` Laravel Rust sends MySQL 8's upsert syntax.
- **Generator.** `--generate` follows the PHP generator (including `unique()` for uniquely indexed text, email and URL columns and a public disk for images) but writes no enum selects or date range filter.
- **Formatting.** Dates use Carbon's month and day names, meridiems, ordinals, `L…` formats and relative times in the 13 languages AlfaKit ships; another language's dates are English. Numbers and money follow the request's language for en, de, fr, nl and hi_IN; other languages, Arabic included, use English digits and separators. Table summaries are formatted in English. The panel's `currency()` and `timezone()` are the defaults of money and date columns and entries unless they set their own, `TextColumn::money("")` is the panel's currency, and date pickers send the panel's timezone. `markdown()` on `TextEntry` is not rendered.
- **Plurals** follow Laravel's rules per language; dates use Carbon's, which differ for Brazilian Portuguese's zero.
- **Sign-in** is the panel's own page (`login()`), as in PHP; each panel made by the generators gets its own. Laravel's password reset "invalid token" message is English.
- **Components and tokens.** Relation managers are identified as `relationManager:<relationship>` (PHP: the class). The context token carries the panel, resource, page, record, user and parent rather than PHP's page class and parameters; it is opaque to clients either way. URLs are relative.
- **Endpoints.** The panel advertises only the internal endpoints it serves. Deferred schemas, table totals, saved views, spreadsheet cells, page method calls, undo, saved dashboard layouts, edit conflicts, chunked uploads and customisable shortcuts are not served, so the renderer hides them; keyboard shortcuts work but can't be customised.
- **CSRF.** Panel routes answer a token mismatch with `419` (with `X-CSRF-Error: token-mismatch`), the status the renderers reload on, as PHP does; Laravel Rust's own routes answer `403`.
- **Flash data across concurrent requests.** The crate keeps a redirect's flash data in the cache for a minute and restores what a concurrent request lost on the next page visit (PHP re-reads the session).
- **Header actions.** `Resource::header_actions()` is called for the list, edit and view pages only.
- **Names that collide with Rust.** The layout `Actions` component is `SchemaActions` in the prelude; the table's row `Group` is `alfakit::tables::Group` (the prelude's `Group` is the layout component); `Split` is kept as the older name of `Flex`.
- **Tests.** There are no PHP-style testing helpers; see [Testing](testing).

## Not ported yet

- Form fields `ModalTableSelect` and `MorphToSelect`; saving a multiple `Select`, a `CheckboxList` or a `Repeater` into a relationship; `storeFileNamesIn()`; chunked uploads; custom rich editor blocks, mentions and plugins; deferred schema loading.
- Table column layouts (`Split`, `Stack`, `Panel`, `Grid`), `ColumnGroup`, `ViewColumn`, the query builder filter, saved views, deferred totals and spreadsheet mode.
- Action undo, `databaseTransaction()`, modal wizard steps, table selects in modals, edit conflict detection; import and export.
- Relation groups and `ManageRelatedRecords` pages; relation managers on the view page; customisable dashboards (saved layouts) and custom page method calls.
- Multi-factor authentication and email verification.
- Multi-tenancy, clusters, plugins, real-time broadcasting of notifications, PWA, AI features and the PHP package's other commands (user creation, themes, upgrade, eject).

For the PHP feature set, start at the [PHP introduction](../getting-started/introduction).
