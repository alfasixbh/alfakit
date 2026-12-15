---
title: Laravel Go feature parity with AlfaKit for PHP
description: What AlfaKit for Laravel Go ports from the PHP package, what differs, and what is not ported yet, area by area.
---

# Laravel Go feature parity with AlfaKit for PHP

The PHP package is the reference: the Go port aims to send the same JSON for the same configuration, and its tests compare the two with golden fixtures generated from PHP. This page reflects **v0.2.3** (10 December 2026), for Laravel Go 0.3, and is kept in step with the module's `PORTING.md`. Each ported type and method is listed in the [API reference](https://pkg.go.dev/github.com/alfasixbh/alfakit-go).

## By area

| Area                                       | Status  | Notes                                                                                                                                              |
| ------------------------------------------ | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Panel configuration](panels)              | Ported  | Brand, navigation, user menu, themes, colours, fonts, design options, global search, command palette, shortcuts, several panels                    |
| [Custom pages](panels#pages-and-resources) | Ported  | Title, heading, layout, width, access, header actions, navigation                                                                                  |
| [Authentication pages](authentication)     | Partial | Login, registration, password reset, email verification, profile; no multi-factor authentication                                                   |
| [Languages](authentication#languages)      | Partial | 13 shipped languages, switcher, right to left, translated validation messages and labels; number and money formats for 5 locales, dates in English |
| [Resources](resources)                     | Ported  | List, create, edit and view pages, data sources, authorisation through `Can`                                                                       |
| [Form fields](forms)                       | Partial | 26 of 27 field types (no `MorphToSelect`)                                                                                                          |
| [Layout components](infolists-and-layout)  | Ported  | Section, Grid, Group, Fieldset, FusedGroup, Tabs, Wizard, Flex, Split, Callout, Text and the rest                                                  |
| [Infolists](infolists-and-layout#entries)  | Ported  | All 8 entry types                                                                                                                                  |
| [Tables](tables)                           | Partial | 8 of 9 column types (no `ViewColumn`), filters, editable cells, bulk actions, groups, summaries, reordering, session persistence                   |
| [Actions](actions)                         | Partial | Modals, forms, confirmation, groups, prebuilt and bulk actions, password confirmation, rate limits, downloads                                      |
| [Notifications](actions#notifications)     | Partial | Toasts and the database bell; no broadcast notifications                                                                                           |
| [Widgets and dashboard](widgets)           | Partial | Stats, chart, table and custom widgets, dashboard filters; one dashboard per panel, no realtime                                                    |
| [Relation managers](relation-managers)     | Partial | Has-many and many-to-many managers, nested resources; no relation groups                                                                           |
| [Generators](generators)                   | Ported  | Install, panel, resource (with `--generate`), relation manager, page, widget, user, doctor; the PHP package's other commands are not ported        |
| Renderers                                  | Ported  | React, Vue and Svelte (`alfakit:install --renderer`), each tested with the playground's browser walkthroughs and a fresh application               |
| Databases                                  | Ported  | SQLite, PostgreSQL, MySQL and MariaDB                                                                                                              |
| Tenancy, MFA, plugins                      | Not yet |                                                                                                                                                    |
| Realtime, PWA, impersonation               | Not yet |                                                                                                                                                    |
| Import, export, spreadsheet, saved views   | Not yet |                                                                                                                                                    |
| Components outside panels (standalone)     | Not yet |                                                                                                                                                    |

The playground builds a React, a Vue and a Svelte entry, and CI runs every browser walkthrough against each.

## Known divergences

Differences in what the browser receives or how a feature behaves, for features that are ported:

- **URLs are paths.** Links are relative (`/admin/posts`), where PHP sends absolute URLs. Panel domains are not ported.
- **Context tokens differ inside.** The token carries the panel, resource, page, record and user rather than PHP's page class; it is opaque to clients either way.
- **Icons:** Heroicon names and AlfaKit's aliases are mapped to Lucide icons. SVG markup and icon URLs are passed through as given (PHP sanitises SVG); custom icon sets are not ported.
- **Colours** are CSS colours; PHP's palettes (`Color::Amber`) are not ported.
- **Formatting:** numbers and money follow English, German, French, Dutch and Hindi (India); other languages fall back to English, and dates are English in every language. Currency names, file sizes, `toMinorUnits` and `Html::toText` are not ported. Markdown (text columns, text entries, the Markdown editor) is rendered with GitHub-flavoured Markdown, raw HTML escaped, then sanitised.
- **Layout:** `DeferLoading()` is accepted and ignored, so children are always sent. Fields inside a component's `Relationship(...)` are shown and validated but not saved. Wizard step hooks are not ported.
- **View page:** no relation managers, sub-navigation or presence, and no infolist relationship aggregates.
- **Relationship selects** load every option, on the page and again when validating a submit.
- **Schema endpoints** (live fields and searchable select options) serve the create and edit forms of top-level resources, action modal forms, field actions' modal forms, the filters form of a resource's or relation manager's table and the dashboard's filters form; not nested resources' forms or lists, nor table widgets' filters.
- **Widgets** have ids you give (`NewStatsOverviewWidget("post-stats")`); PHP derives them from the class.
- **Relation managers** are identified as `relationManager:<relationship>`; PHP uses the class. A nested resource's parent breadcrumb opens the parent's edit page, where PHP opens its view page.
- **Auth routes:** password reset and email verification links use the global route names `password.reset` and `verification.verify`; a second panel that enables them needs its own names. Only the login URL segment is configurable.
- **Rate limits** use Laravel Go's token bucket, not PHP's fixed window, so the "wait N seconds" message can differ.
- **Downloads** from actions are kept in the cache and served once from `_alfakit/actions/download/{id}`, not from a signed URL.
- **Redirects back** after an action follow the Referer only on the application's own host; otherwise they go to the panel root.
- **URL sanitising** also decodes numeric character references without a semicolon, which is stricter than PHP.
- **Tables:** summaries have no custom aggregates, query narrowing or formatting, and saving a cell or a new row order runs no database transaction.
- **Uploads:** a form's uploaded files and inserted editor images are moved into place only after the record is written; when the write fails they stay temporary and the record's old files are kept. Chunked uploads, attachment providers and private attachment URLs are not ported.
- **Validation messages** follow the request's language, from the Laravel Lang lines the module embeds, and name the field by its label. Rules Laravel Lang has no line for (`after_today`, `before_today`, `today_or_after`, `today_or_before`, `allowed_keys`, `required_keys`) and failures with a message of their own keep Laravel Go's or AlfaKit's text; the `attributes` and `custom` lines are not used. A multiple select's items are named by the parent field (`The selected tags is invalid.`), where PHP names the item path.
- **Translated labels:** `TranslateLabel()` exists where PHP has it (fields, entries, layout components and builder blocks), not on columns, filters or actions. There is no `configureUsing()` to turn it on for every field, it takes no `false`, and a tab's slug is made from the untranslated label (PHP slugs the translated one).
- **Untranslated texts:** Select's language and currency option names are English.
- **Users:** panel users implement Laravel Go 0.3's `auth.Authenticatable` (and `auth.MustVerifyEmail` for email verification); the panel builds and checks verification links itself.
- **Form pages:** the submit action has no confirmation modal option, and there is no "Create & create another" action.
- **Action forms:** fields the browser did not send take the action's own record's values (none for a create action), then their `Default`. An action posted with an empty form state reads as an empty form.

## Not ported yet

- **Panels:** tenancy, plugins, panel domains, PWA, realtime, impersonation, the debug panel and dev tools, guest-accessible pages, starter-kit and portal panels, page-scoped slots and render hooks other than the footer credit, SPA prefetch, the navigation builder, deferred navigation badges, actions in the user menu, custom command palette commands, and a resource's opt-out of recent records.
- **Authentication:** multi-factor authentication (Laravel Go has no one-time codes yet), invitation-only registration.
- **Forms:** `MorphToSelect`, Select's create and edit option forms, many-to-many `Select` and `CheckboxList`, RichEditor custom blocks, mentions and plugins, ModalTableSelect's picker table.
- **Tables:** `ViewColumn`, column groups, content layouts (split, stack, grid), tabs, saved views, simple, cursor and load-more pagination, deferred totals, the spreadsheet, `records()` tables, aggregate columns, enum states, remote select-column options.
- **Actions:** wizards in action modals, undo, `databaseTransaction`, modal lifecycle hooks, gate ability strings, broadcast notifications, and the Export, Import, History, Impersonate and LocaleSwitcher actions.
- **Widgets:** realtime (`live()`), customizable dashboards, page table widgets, `canView()` from policies, actions inside widgets, more than one dashboard.
- **Resources:** relation groups, sub-navigation, `ManageRelatedRecords` pages, API resources.
- **Endpoints:** the panel advertises only the internal endpoints it serves; deferred schemas, table totals, saved views, spreadsheet cells, page method calls, undo, saved dashboard layouts, edit conflicts, chunked uploads and customisable shortcuts are not served, and the renderer hides them.
- **Tooling:** the setup wizard, testing helpers and the PHP package's other commands (themes, importers and exporters, upgrade, the frontend component generators).
