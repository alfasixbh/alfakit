---
title: Resources in AlfaKit for Laravel Rust
description: Define a resource with the Resource trait, read its records through a DataSource, and control its pages and authorisation.
php: resources/overview
---

# Resources in AlfaKit for Laravel Rust

A resource manages one kind of record: a list page (its table), create and edit pages (its form) and, when it has an infolist, a view page. In Rust it is a type that implements the `Resource` trait and is registered with `Panel::resource()`. `make:alfakit-resource Post --generate` writes one from a database table (see [Commands](generators)).

```rust
use std::sync::Arc;

use alfakit::prelude::*;

pub struct PostResource;

impl Resource for PostResource {
    fn slug(&self) -> &str {
        "posts"
    }

    fn model_label(&self) -> &str {
        "post"
    }

    fn plural_model_label(&self) -> &str {
        "posts"
    }

    fn record_title_attribute(&self) -> Option<&str> {
        Some("title")
    }

    fn source(&self) -> Arc<dyn DataSource> {
        Arc::new(TableSource::new("posts").soft_deletes().belongs_to("author", "users", "author_id", "name"))
    }

    fn form(&self, _scope: &Scope) -> Form {
        Form::new().schema(schema![
            TextInput::make("title").required().max_length(120),
            Textarea::make("body"),
        ])
    }

    fn table(&self, _scope: &Scope) -> Table {
        Table::new()
            .columns(columns![
                TextColumn::make("title").sortable().searchable(),
                TextColumn::make("author.name").label("Author"),
            ])
            .filters(filters![TrashedFilter::make()])
            .paginated([10, 25, 50])
    }
}
```

`slug`, the two labels, `source`, `form` and `table` are required; the rest have defaults. `form` and `table` receive the request's `Scope`: the signed-in user (`scope.user`), the operation (`scope.operation`: `Operation::Create`, `Edit` or `View`), the record (`scope.record`) and the form state. Build what the request needs with plain code instead of PHP's closures:

```rust
fn form(&self, scope: &Scope) -> Form {
    if scope.operation == Some(Operation::Create) {
        return Form::new().schema(schema![TextInput::make("title").required()]);
    }

    Form::new().schema(schema![TextInput::make("title").required(), Textarea::make("body")])
}
```

## Records and data sources

Records are `Record` values (a key and a JSON map of attributes) read and written through a `DataSource`. `TableSource` covers a database table:

| Method                                                                                                           | What it does                                                    |
| ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `TableSource::new("posts")`                                                                                      | The table, keyed by `id`, with `created_at`/`updated_at`        |
| `key("uuid")`                                                                                                    | Another primary key column                                      |
| `without_timestamps()`                                                                                           | No `created_at`/`updated_at`                                    |
| `soft_deletes()`                                                                                                 | Reads `deleted_at`; enables trashed filters and restore actions |
| `belongs_to(name, table, foreign_key, title_column)`                                                             | A relationship for `author.name` columns, selects and filters   |
| `has_many(name, TableSource::new(...), foreign_key)`                                                             | For [relation managers](relation-managers) and nested resources |
| `belongs_to_many(name, related, pivot_table, foreign_pivot_key, related_pivot_key, title_column, pivot_columns)` | For attach and detach                                           |
| `cast(column, Cast::Boolean)` / `Cast::Json`                                                                     | Reads `0`/`1` as booleans, JSON text as objects                 |

Only column names you declare (columns, filters, relationships) reach SQL; request text never does.

Declare a cast when the database's type is not the one the panel needs. SQLite and MySQL return booleans as `0`/`1` and JSON as text: without `Cast::Boolean` the record holds `1` (what a `TextColumn`, `record.get()` and your action code see), and without `Cast::Json` it holds a string, so a `KeyValueEntry` or `RepeatableEntry` shows its placeholder. Form fields (`Toggle`, `Repeater`, `KeyValue`, `TagsInput`) read either form. `Cast::Date` keeps the date of a MySQL `date` column read as a date-time. PostgreSQL returns real booleans and JSON, so casts change nothing there; declare them anyway to keep the resource portable. `make:alfakit-resource --generate` writes them for the columns it recognises.

A record is the row as JSON: `record.key`, `record.attributes` (a `serde_json::Map`), `record.get("author.name")` and `record.text("title")`; see [Reading and changing the record](actions#reading-and-changing-the-record) for an example in an action.

For records that are not a plain table (an API, a model with its own events), implement `DataSource` yourself: `list`, `find`, `create`, `update` and `delete` are required; restore, options, relationships and aggregates have defaults you override as needed. `create(attributes)` and `update(key, attributes)` receive the form's stored values as a `serde_json::Map` (text, numbers, booleans, lists and maps as JSON; dates as `"2026-01-05"` and date-times as `"2026-01-05 10:30:00"` in the application's timezone) and set no timestamps: add `created_at` and `updated_at` yourself if your table has them, as `TableSource` does with `laravel::now()`. The [API reference on docs.rs](https://docs.rs/alfakit/latest/alfakit/source/trait.DataSource.html) has the trait's signatures.

## Pages

| Page   | URL                             | Needs                                                                           |
| ------ | ------------------------------- | ------------------------------------------------------------------------------- |
| List   | `/{panel}/{slug}`               | `table()`                                                                       |
| Create | `/{panel}/{slug}/create`        | `form()`                                                                        |
| Edit   | `/{panel}/{slug}/{record}/edit` | `form()`; shows `relations()` below the form                                    |
| View   | `/{panel}/{slug}/{record}`      | `infolist()` returning `Some` (see [Infolists](infolists-and-layout#view-page)) |

Other trait methods change the pages:

- `header_actions(page, scope)`: the buttons above a page (`page` is `"list"`, `"edit"` or `"view"`); a "New post" button on the list by default. See [Actions](actions).
- `header_widgets()` / `footer_widgets()`: widgets above or below the list's table. See [Widgets](widgets).
- `relations()`: [relation managers](relation-managers) on the edit page.
- `has_wizard(page)`: `true` when the form of the `"create"` or `"edit"` page is a `Wizard`, so the page's Create and Cancel (Save) buttons show only on its last step (`false` by default). See [Tabs and wizards](infolists-and-layout#tabs-and-wizards).

## Custom pages

A page that is not a resource's implements `Page` and is registered with `Panel::page()`. It has a title, optional header actions, and content blocks; `pages::schema_block()` turns layout components into one:

```rust
use alfakit::pages;
use alfakit::prelude::*;
use serde_json::Value;

pub struct ReportsPage;

impl Page for ReportsPage {
    fn slug(&self) -> &str {
        "reports"
    }

    fn title(&self, _scope: &Scope) -> String {
        "Reports".into()
    }

    fn navigation_icon(&self) -> Option<&str> {
        Some("chart-bar")
    }

    fn header_actions(&self, _scope: &Scope) -> Vec<Action> {
        vec![Action::make("refresh").label("Refresh").action(|_call| Box::pin(async { Ok(ActionOutcome::notify("Refreshed")) }))]
    }

    fn content(&self, scope: &Scope) -> BoxFuture<'_, laravel::Result<Vec<Value>>> {
        let block = pages::schema_block(&schema![Section::make("Summary").schema(schema![Text::make("Revenue is up 12%.")])], scope);

        Box::pin(async move { Ok(vec![block]) })
    }
}
```

Register it on the panel with `.page(reports::ReportsPage)`; it is served at `/admin/reports`. `heading()`, `subheading()`, `navigation_group()`, `navigation_sort()`, `navigation_badge()` and `can_access()` are optional. `make:alfakit-page Reports` writes the same starting point in a new `src/admin/reports.rs`, so use it instead of writing the file by hand, not after (see [Commands](generators#makealfakit-page)).

## Nested resources

A resource whose records belong to another resource's record lives under it, at `/admin/posts/{post}/comments`. Declare the has-many relationship on the parent's source and return a `ParentResource` (the parent's slug and the relationship):

```rust
impl Resource for CommentResource {
    fn parent(&self) -> Option<ParentResource> {
        Some(ParentResource::new("posts", "comments"))
    }
    // slug "comments", source, form, table…
}
```

Register both resources on the panel. A nested resource has no top-level pages and no navigation item, so link to it from the parent: a row action with `record_url(|record| record.map(|record| format!("/admin/posts/{}/comments", record.key_string())))` on the parent's table (see [Relation managers](relation-managers#nested-resources)). From 0.2.2, its records are read through its own `source()` kept to the parent record, so its relationships and casts work; a custom `DataSource` used this way must honour `Constraint::Equals` in `list`. `make:alfakit-resource Comment --nested=Post` generates one.

## Authorization

Every resource is open to every signed-in user of the panel until you override `can`. It receives an `Ability` and the scope, and returns a future:

```rust

impl Resource for PostResource {
    fn can(&self, ability: Ability, scope: &Scope) -> BoxFuture<'_, bool> {
        let is_editor = scope.user.email.ends_with("@example.com");

        Box::pin(async move { is_editor || matches!(ability, Ability::ViewAny | Ability::View) })
    }
    // …
}
```

| Ability                              | Checked by                                                             |
| ------------------------------------ | ---------------------------------------------------------------------- |
| `ViewAny`                            | the list page                                                          |
| `View`                               | the view page, `ViewAction`                                            |
| `Create`                             | the create page and its save, `CreateAction`                           |
| `Update`                             | the edit page and its save, `EditAction`, editable table columns       |
| `Delete` / `ForceDelete` / `Restore` | the delete, force-delete and restore actions (and their bulk versions) |
| `Replicate`                          | `ReplicateAction`                                                      |

A refused page or save answers 403; refused prebuilt actions are hidden. Bulk actions authorise each selected record. Unlike PHP, there are no policies or gates to discover: `can` is the only place. Custom actions use `authorize()` or `authorize_ability()` (see [Actions](actions)).

The [PHP resources overview](../resources/overview) covers the concepts in more depth; the [`Resource` trait on docs.rs](https://docs.rs/alfakit/latest/alfakit/resource/trait.Resource.html) lists every method.
