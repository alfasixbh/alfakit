---
title: Laravel Rust feature parity with AlfaKit for PHP
description: Which AlfaKit features the Laravel Rust crate has ported, which are partial, how it differs from PHP, and what is not ported yet.
---

# Laravel Rust feature parity with AlfaKit for PHP

This page reflects the `alfakit` crate on 9 December 2026. The port is built area by area on branches and merged into `main`. By that morning, tables, actions, layout and infolists, widgets, relation managers, the generators, and panel configuration with authentication pages, languages and custom pages were merged. **Forms** (the full field set) was still being merged; rows marked "(branch)" describe that code.

The renderer is unchanged: the crate sends the same schema contract as the PHP package, checked against golden JSON fixtures exported from it, so `@alfakit/react` draws both.

## By area

| Area                                            | Status  | Notes                                                                                                                           |
| ----------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Resources: list, create, edit, view, delete     | Ported  | Records come from a data source instead of Eloquent                                                                             |
| Authorization                                   | Ported  | `Resource::can()` per ability instead of policies                                                                               |
| Nested resources                                | Ported  | `parent()` with a has-many relationship                                                                                         |
| Relation managers                               | Ported  | Has-many and belongs-to-many; edit page only                                                                                    |
| Tables                                          | Ported  | 8 column types, filters, search, sort, pagination, grouping, summaries, bulk actions, editable columns                          |
| Actions and modals                              | Ported  | Prebuilt record and bulk actions, forms, confirmation, password confirmation, rate limits, downloads                            |
| Notifications                                   | Ported  | Toasts and database notifications (the bell polls)                                                                              |
| Layout components                               | Ported  | Section, Grid, Tabs, Wizard, Fieldset, Flex, Callout, EmptyState and more                                                       |
| Infolists                                       | Ported  | 8 entry types, view page                                                                                                        |
| Widgets and dashboard                           | Ported  | Stats, chart, table and custom widgets, dashboard filters, lazy loading, polling                                                |
| Panel configuration                             | Ported  | Themes, colours, fonts, layout, navigation groups and items, user menu, several panels                                          |
| Custom pages                                    | Ported  | The `Page` trait and `Panel::page()`                                                                                            |
| Global search and command palette               | Ported  |                                                                                                                                 |
| Authentication                                  | Partial | Sign-in (with throttling), registration, password reset, profile; the installer still writes the application's own sign-in page |
| Languages and RTL                               | Partial | 13 language packs, switcher, RTL, currency and timezone; tables, forms and actions still send English text                      |
| Commands                                        | Partial | Install, panel, resource (with `--generate`), relation manager, widget, page, doctor; most PHP commands are missing             |
| Form fields                                     | Partial | `main`: TextInput, Textarea, Select, Toggle. (branch): 25 field types                                                           |
| Frontends                                       | Partial | The installer and doctor set up React; Vue and Svelte renderers are untested with the crate                                     |
| Multi-factor authentication, email verification | Not yet |                                                                                                                                 |
| Multi-tenancy                                   | Not yet |                                                                                                                                 |
| Import and export                               | Not yet |                                                                                                                                 |
| Plugins                                         | Not yet |                                                                                                                                 |
| Clusters                                        | Not yet |                                                                                                                                 |
| Real-time broadcasting                          | Not yet | The notifications bell polls                                                                                                    |

## Known divergences

These are deliberate or structural, and will stay after the merges:

- **Data sources, not models.** A resource reads and writes through a `DataSource`, usually a `TableSource` over one table. Relationships (`belongs_to`, `has_many`, `belongs_to_many`) are declared on the source, and only declared names reach SQL. Relationship aggregates (`counts()`, `sum()`) are not ported: return them from your source as attributes.
- **Rust names and closures.** Methods are snake_case (`max_length`, `date_time`). Closures receive what they need as arguments (`&Scope`, `&Record`, `&mut StateUpdate`, `ActionCall`) instead of PHP's injected `$record`, `$get` and `$set`. Schemas are built per request from the `Scope`.
- **Option arguments.** Where PHP has optional parameters, Rust takes an `Option`: `TextEntry::date_time(None)`, `money(Some("EUR"))`. Some column and entry methods differ (`TextColumn::date_time()` takes no format).
- **Enums.** PHP enums become `EnumCase::new(value, label)` with a colour and icon.
- **Visibility by operation.** On fields, `visible_on()` and `hidden_on()` take one `Operation`; on layout components and entries, a list.
- **Validation.** Rules are Laravel Rust's (`rule(|| Rule::…)`); messages are Laravel's English messages. `unique()` is not ported.
- **Formatting.** Dates are formatted in English. `markdown()` on `TextEntry` is not rendered.
- **Sign-in.** The installer writes the application's own sign-in page rather than turning on AlfaKit's (`login()`). A second panel created by the generator signs in at the first panel's login URL.
- **Header actions.** `Resource::header_actions()` is called for the list, edit and view pages only.
- **Names that collide with Rust.** The layout `Actions` component is `SchemaActions` in the prelude; the table's row `Group` is `alfakit::tables::Group` (the prelude's `Group` is the layout component); `Split` is kept as the older name of `Flex`.
- **Tests.** There are no PHP-style testing helpers; see [Testing](testing).

## Not ported yet

- Form fields `ModalTableSelect` and `MorphToSelect`; saving a multiple `Select`, a `CheckboxList` or a `Repeater` into a relationship; `storeFileNamesIn()`; custom rich editor blocks, mentions and plugins.
- Table column layouts (`Split`, `Stack`, `Panel`, `Grid`), `ColumnGroup`, `ViewColumn`, the query builder filter, saved views and spreadsheet mode.
- Action undo, `databaseTransaction()`, modal wizard steps, table selects in modals; import and export.
- Relation groups and `ManageRelatedRecords` pages; relation managers on the view page.
- Multi-factor authentication and email verification.
- Translation of the text tables, forms, actions and infolists send, and non-English date formatting.
- Multi-tenancy, clusters, plugins, real-time broadcasting of notifications, PWA, AI features and the PHP package's other commands (user creation, themes, upgrade, eject).

For the PHP feature set, start at the [PHP introduction](../getting-started/introduction).
