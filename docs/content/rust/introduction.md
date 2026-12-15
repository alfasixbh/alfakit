---
title: AlfaKit for Laravel Rust
description: AlfaKit for Laravel Rust, the alfakit crate (0.2.4, beta), ports AlfaKit's server side to Laravel Rust 0.3, rendered by the same React, Vue or Svelte frontend and JSON schema contract as the PHP package.
php: getting-started/introduction
---

# AlfaKit for Laravel Rust

AlfaKit for Laravel Rust is the `alfakit` crate: AlfaKit's panels, resources, forms, tables, actions and widgets described in Rust and served by a [Laravel Rust](https://laravel.com/rust/docs) application. It sends the same JSON as the PHP package, so the unchanged `@alfakit/react`, `@alfakit/vue` or `@alfakit/svelte` frontend renders it. Version 0.2.4 is a beta of a port to a framework that is itself pre-1.0: try it, and check the [feature parity](parity) page before you rely on a feature.

## Status

- **The crate is a beta (`0.2.4`).** It is on [crates.io](https://crates.io/crates/alfakit) as `alfakit = "0.2"` (`cargo add alfakit`), with API docs on [docs.rs](https://docs.rs/alfakit). While it is `0.x`, a minor release may change the API.
- **React, Vue or Svelte.** `alfakit:install --renderer=react|vue|svelte` sets up `@alfakit/react`, `@alfakit/vue` or `@alfakit/svelte`; every browser test runs against each in CI.
- **SQLite, PostgreSQL, MySQL and MariaDB.** CI runs the crate's database tests on PostgreSQL 17, MySQL 8 and MariaDB 11. MariaDB needs a `mariadb://` URL (see [Installation](installation#databases)).
- **It targets Laravel Rust 0.3**, itself pre-1.0. Its APIs can change between releases, and the crate follows them.
- **The port is incomplete.** Most areas are ported, some are partial. The [feature parity](parity) page lists what is ported, what differs and what is missing.

## How it relates to the PHP package

The PHP package (`alfasix/alfakit`) is the reference. The crate ports its server side only:

|                          | PHP package                                           | Rust crate                                          |
| ------------------------ | ----------------------------------------------------- | --------------------------------------------------- |
| Server framework         | Laravel 13                                            | Laravel Rust 0.3                                    |
| Panel definitions        | PHP classes, fluent methods                           | Rust traits and builders                            |
| Frontend                 | `@alfakit/react`, `@alfakit/vue`, `@alfakit/svelte`   | `@alfakit/react`, `@alfakit/vue`, `@alfakit/svelte` |
| JSON sent to the browser | the schema contract                                   | the same schema contract                            |
| Internal endpoints       | `/{panel}/_alfakit/*` with an encrypted context token | the same endpoints and token                        |

What that means in practice:

- **Same frontend, same contract.** The renderer cannot tell which server it talks to. Themes, icons and the components you register in the frontend work the same.
- **Golden fixtures.** The crate's tests compare its JSON with fixtures generated from the PHP package (one folder per area: forms, tables, actions, infolists, widgets, pages, panel options, endpoints and more). A case that differs on purpose is listed with its reason, and those reasons are summarised on the [parity page](parity#known-divergences).
- **Same names, in snake case.** Builders keep the PHP method names in snake case: `maxLength()` is `max_length()`, `recordActions()` is `record_actions()`, `toggledHiddenByDefault()` is `toggled_hidden_by_default()`. Not every PHP method or argument is ported, and some take different arguments (a key, a `bool`, a `u32`), so check a method on these pages or in the [API reference on docs.rs](https://docs.rs/alfakit) before you use it from a PHP page; [Feature parity](parity) lists what is missing.
- **Built per request.** Where PHP takes a closure (`fn (Get $get, ?Model $record) => ...`), a Rust resource builds its form or table for the request's `Scope` (user, operation, record, form state) with plain code. Callbacks remain only for work done per row or later: cell formatting, action handlers, `after_state_updated`.

```rust
use alfakit::prelude::*;

Form::new().schema(schema![
    Section::make("Post").schema(schema![
        TextInput::make("title").required().max_length(120),
        Textarea::make("body"),
    ]),
])
```

The PHP equivalent is `TextInput::make('title')->required()->maxLength(120)`.

## Records come from a data source

There are no Eloquent models. A resource reads and writes its records through a `DataSource`; the crate's `TableSource` works on a database table with Laravel Rust's query builder, and declares relationships, casts and soft deletes itself:

```rust
TableSource::new("posts")
    .soft_deletes()
    .belongs_to("author", "users", "author_id", "name")
    .cast("is_featured", Cast::Boolean)
```

You can implement `DataSource` yourself for records that live elsewhere. See [Resources](resources).

## About the examples

Most snippets on these pages are fragments: a `form()` or `table()` method, or one builder, meant to go inside a resource like the one on [Resources](resources). They use `use alfakit::prelude::*;` and `serde_json::json!`, and some refer to types defined elsewhere, such as `PostResource`, `ReportsPage` or the `dashboard()` function. The [playground](https://github.com/alfasixbh/alfakit-rust/tree/main/playground) is a complete Laravel Rust application (resources, relation managers, nested resources, widgets and a dashboard) to read for the code around a fragment. The [API reference on docs.rs](https://docs.rs/alfakit) lists every type and method with its arguments.

## When to choose it

Choose the Rust crate when:

- your application is a Laravel Rust application, or you are evaluating one, and you want an admin panel in the same binary;
- the features you need are marked Ported on the [parity page](parity).

Choose the PHP package when:

- you need a feature the port lacks (tenancy, plugins, import/export, undo, multi-factor authentication and the query builder are not ported);
- you need a 1.0 API.

Both share the frontend, so a team can learn AlfaKit on one and use the other.

## Next steps

- [Installation](installation): `cargo add alfakit`, run `alfakit:install`, sign in.
- [Panels](panels), [Resources](resources), [Forms](forms), [Tables](tables), [Actions](actions).
- [Commands](generators): every generator and its options.
- [Feature parity](parity): what is ported and what is not.
