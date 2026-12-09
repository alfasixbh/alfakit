---
title: 'AlfaKit for Laravel Rust and Laravel Go: now in beta'
description: AlfaKit's admin panel builder is being ported to Laravel Rust and Laravel Go. Both ports send the same JSON as the PHP package to the unchanged React renderer.
date: '2026-12-09'
author: Alfa Six
---

AlfaKit started as a PHP package: you describe panels, resources, forms, tables, actions and widgets in Laravel, and React, Vue or Svelte draw them through Inertia. The renderers never needed PHP. They read a JSON schema and post back to a handful of internal endpoints, so any server that speaks that contract can drive them.

Today we are publishing the first documentation for two ports of AlfaKit's server side, both in beta:

- **[AlfaKit for Laravel Rust](/rust)**, the `alfakit` crate, for [Laravel Rust](https://laravel.com/rust/docs) 0.2.
- **[AlfaKit for Laravel Go](/go)**, the `github.com/alfasixbh/alfakit-go` module, for Laravel Go 0.2.

## The same panel, three languages

The PHP package stays the reference. Each port mirrors its API in the language's own style and sends the same JSON. In PHP:

```php
TextInput::make('title')->required()->maxLength(120)
```

In Rust, builder methods keep the PHP names in snake_case:

```rust
TextInput::make("title").required().max_length(120)
```

In Go, types keep the PHP class names and constructors are `New<Class>`:

```go
alfakit.NewTextInput("title").Required().MaxLength(120)
```

The browser side is the published `@alfakit/react`, unchanged. To keep the ports honest, their test suites compare what they send with golden JSON fixtures generated from the PHP package, component by component. Where a port differs on purpose, its parity page says so.

## What works today

Both ports have panels with themes and navigation, AlfaKit's sign-in, registration, password reset and profile pages, 13 languages with right-to-left layouts, resources, tables with filters, bulk actions, groups and summaries, actions with modals and notifications, layout components, infolists, widgets and dashboards, relation managers and nested resources, and nearly all of the PHP package's form fields, from date pickers to repeaters, builders, uploads and rich editors.

The Rust crate also ships generators: `laravel alfakit:install` sets up the panel and the React entry, `laravel make:alfakit-resource Post --generate` writes a resource from a table, and `laravel alfakit:doctor` checks the setup. The Go module has no generators yet; its docs give copy-paste skeletons instead.

## What "beta" means here

Laravel Rust and Laravel Go are themselves at 0.2, and the ports are pre-releases: the crate is not on crates.io yet and the Go module has no tags, so you add them from Git and pin a commit. Records come from a data source over your tables rather than Eloquent, and some features are not ported yet, among them multi-tenancy, multi-factor authentication, plugins and import and export.

We have written the gaps down rather than hide them. Before you build on either port, read its feature parity page:

- [Laravel Rust feature parity](/docs/rust/parity)
- [Laravel Go feature parity](/docs/go/parity)

## Get started

- Rust: [installation](/docs/rust/installation), then [resources](/docs/rust/resources).
- Go: [installation](/docs/go/installation), then [resources](/docs/go/resources).

Every PHP docs page that has an equivalent now has a switcher at the top, so you can move between PHP, Laravel Rust and Laravel Go on the same topic. Questions and bug reports are welcome on the [community page](/community).
