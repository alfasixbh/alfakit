---
title: AlfaKit for Laravel Go
description: AlfaKit for Laravel Go (v0.2.5, beta) builds admin panels in Go and renders them with the same React, Vue or Svelte frontend as the PHP package.
php: getting-started/introduction
---

# AlfaKit for Laravel Go

AlfaKit for Laravel Go is a port of AlfaKit's server side to [Laravel Go](https://laravel.com) 0.3, as the Go module `github.com/alfasixbh/alfakit-go`. You describe panels, resources, forms, tables, actions and widgets in Go, and the unchanged `@alfakit/react`, `@alfakit/vue` or `@alfakit/svelte` renderer draws them through Inertia. Version v0.2.5 is a beta: expect API changes between v0.x releases.

## Status

- **The module is a beta (v0.2.5).** Add it with `go get github.com/alfasixbh/alfakit-go@v0.2.5`; the API reference is on [pkg.go.dev](https://pkg.go.dev/github.com/alfasixbh/alfakit-go). While it is v0.x, a minor release may change the API.
- **React, Vue or Svelte.** `alfakit:install --renderer=react|vue|svelte` sets up the renderer; the playground's browser walkthroughs and a fresh application run against each in CI.
- **SQLite, PostgreSQL, MySQL and MariaDB.** CI runs the module's tests on PostgreSQL 17, MySQL 8 and MariaDB 11 as well as SQLite (see [Installation](installation#databases)).
- **It targets Laravel Go 0.3**, itself pre-1.0: the framework says releases before 1.0 may change APIs and configuration.
- **Not everything is ported.** Panels, authentication pages, languages, layout components, infolists, widgets, relation managers, nested resources, actions, notifications, tables, 26 of the 27 form fields and the generators (`alfakit:install`, `make:alfakit-*`, `alfakit:doctor`) are ported. [Feature parity](parity) lists what works and what does not, area by area.

## How it relates to the PHP package

The PHP package (`alfasix/alfakit`) is the reference. The Go module sends the same JSON, the [schema contract](../advanced/schema-contract), to the same renderers:

- **Same frontends.** The browser side is the published `@alfakit/react`, `@alfakit/vue` or `@alfakit/svelte` from npm. Nothing is forked, and the port's browser tests run against all three.
- **Same JSON.** The Go tests compare the module's output with golden JSON generated from the PHP package, one fixture file per component. Cases that differ are listed with the reason, and the user-visible ones are in [Known divergences](parity#known-divergences).
- **Same endpoints.** Panels post to the same internal `/_alfakit/*` endpoints with an encrypted context token, and validation, authorisation and queries run on the server.

## Naming

Types keep the PHP class names, constructors are `New<Class>`, and builder methods keep the PHP names in Go case and return the receiver:

```go
// PHP: TextInput::make('title')->required()->maxLength(120)
alfakit.NewTextInput("title").Required().MaxLength(120)
```

A PHP option that takes a closure becomes a second method next to the plain one, named `…When` for conditions or `…Using` for computed values:

```go
alfakit.NewTextInput("title").Required()          // always required
alfakit.NewTextInput("title").RequiredWhen(func(s *alfakit.Scope) bool {
	return s.Operation == alfakit.OperationCreate // required only when creating
})
```

The names map, but not every PHP method or argument is ported, and some take different arguments (`Grow(bool)`, `Stat.URL(url, newTab)`), so check a method on these pages or in the [API reference on pkg.go.dev](https://pkg.go.dev/github.com/alfasixbh/alfakit-go) before you use it from a PHP page; [Feature parity](parity) lists what is missing.

Resources are plain Go types. The form and the table are built for each request from a `*alfakit.Scope` (the operation, the record, the signed-in user and the form state), so most PHP closures turn into ordinary `if` statements:

```go
type Posts struct{}

func (Posts) Slug() string               { return "posts" }
func (Posts) ModelLabel() string         { return "post" }
func (Posts) Source() alfakit.DataSource { return alfakit.NewTableSource("posts") }

func (Posts) Form(s *alfakit.Scope) *alfakit.Form {
	return alfakit.NewForm(alfakit.NewTextInput("title").Required().MaxLength(120))
}

func (Posts) Table(s *alfakit.Scope) *alfakit.Table {
	return alfakit.NewTable(alfakit.NewTextColumn("title").Sortable().Searchable())
}
```

Optional features are small interfaces that a resource implements when it needs them, such as `NavigationIcon()` or `Can(ability, scope)`. See [Resources](resources).

## When to choose it

Choose the Go port when:

- your application is a Laravel Go application, or you want a single static binary for an internal tool;
- the forms, tables and pages you need are in the [ported list](parity);
- you can live with a beta API that may change between v0.x releases.

Choose the [PHP package](../getting-started/introduction) when you need what is not ported yet: tenancy, multi-factor authentication, plugins, realtime, PWA, import and export actions, the spreadsheet and saved table views, or the setup wizard and the PHP package's other commands. The PHP package is also the more mature one.

## Next steps

- [Installation](installation): `go get` the module, run `alfakit:install`, create a user and sign in.
- [Generators](generators): every command and its options.
- [Panels](panels) and [Resources](resources): the building blocks.
- [Feature parity](parity): what is ported, what differs and what is missing.
