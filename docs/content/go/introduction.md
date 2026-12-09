---
title: AlfaKit for Laravel Go
description: AlfaKit for Laravel Go builds admin panels in Go and renders them with the same React frontend as the PHP package.
php: getting-started/introduction
---

# AlfaKit for Laravel Go

AlfaKit for Laravel Go is a port of AlfaKit's server side to [Laravel Go](https://laravel.com) 0.2, as the Go module `github.com/alfasixbh/alfakit-go`. You describe panels, resources, forms, tables, actions and widgets in Go, and the unchanged `@alfakit/react` renderer draws them through Inertia. Both Laravel Go and the module are pre-release: expect breaking changes before 1.0.

## Status

- **Laravel Go is in beta.** The framework itself says releases before 1.0 may change APIs and configuration.
- **The module is pre-release.** It has no tags yet and is not on the Go module proxy; see [Installation](installation) for how to add it today.
- **Not everything is ported.** Panels, authentication pages, languages, layout components, infolists, widgets, relation managers, nested resources, actions, notifications and tables are on the main branch. The full set of form fields is finished on its own branch and still being merged. [Feature parity](parity) lists what works and what does not, area by area.

## How it relates to the PHP package

The PHP package (`alfasix/alfakit`) is the reference. The Go module sends the same JSON, the [schema contract](../advanced/schema-contract), to the same renderers:

- **Same frontends.** The browser side is the published `@alfakit/react` from npm. Nothing is forked. The Vue and Svelte renderers read the same JSON, but the port's tests do not exercise them yet.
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
- you can live with pre-release APIs and pin a commit.

Choose the [PHP package](../getting-started/introduction) when you need what is not ported yet: tenancy, multi-factor authentication, plugins, realtime, PWA, import and export actions, the spreadsheet and saved table views, or the generators and setup wizard. The PHP package is also the one that is released and versioned.

## Next steps

- [Installation](installation): add the module to a Laravel Go application and wire up the first panel.
- [Panels](panels) and [Resources](resources): the building blocks.
- [Feature parity](parity): what is ported, what differs and what is missing.
