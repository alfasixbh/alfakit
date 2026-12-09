---
title: Generators in AlfaKit for Laravel Go
description: AlfaKit for Laravel Go has no install or make commands yet; copy these panel and resource skeletons instead.
php: advanced/commands
---

# Generators in AlfaKit for Laravel Go

The Go port has no generators yet. There is no `alfakit:install`, no `make:alfakit-resource` and no setup wizard: the PHP [commands](../advanced/commands) have no Go counterparts. Set up the panel by hand as described in [Installation](installation), then copy the skeletons below. They come from the module's playground application.

## A panel

`admin/admin.go`:

```go
// Package admin holds the application's AlfaKit panels.
package admin

import (
	alfakit "github.com/alfasixbh/alfakit-go"

	"app/models"
)

// Panel is the /admin panel.
var Panel = alfakit.NewPanel[models.User]("admin").
	Brand("Acme").
	ErrorPage("Error").
	Login().
	Resource(Posts{})
```

`models/panel_user.go`:

```go
package models

import alfakit "github.com/alfasixbh/alfakit-go"

// PanelUser is how AlfaKit's panels show the user.
func (u *User) PanelUser() alfakit.PanelUser {
	return alfakit.PanelUser{Key: u.ID, Name: u.Name, Email: u.Email}
}
```

In `routes/web.go`, inside `Web`:

```go
admin.Panel.Routes(route)
```

## A resource

`admin/posts.go`, for a `posts` table with `title`, `body`, `status` and timestamps:

```go
package admin

import (
	alfakit "github.com/alfasixbh/alfakit-go"
)

var posts = alfakit.NewTableSource("posts")

// Posts is the posts table, managed at /admin/posts.
type Posts struct{}

func (Posts) Slug() string                 { return "posts" }
func (Posts) ModelLabel() string           { return "post" }
func (Posts) NavigationIcon() string       { return "file-text" }
func (Posts) RecordTitleAttribute() string { return "title" }
func (Posts) Source() alfakit.DataSource   { return posts }

func (Posts) Form(s *alfakit.Scope) *alfakit.Form {
	return alfakit.NewForm(
		alfakit.NewTextInput("title").Required().MaxLength(120),
		alfakit.NewSelect("status").Required().Options(
			alfakit.Option{Value: "draft", Label: "Draft"},
			alfakit.Option{Value: "published", Label: "Published"},
		),
		alfakit.NewTextarea("body").Rows(6).ColumnSpanFull(),
	)
}

func (Posts) Table(s *alfakit.Scope) *alfakit.Table {
	return alfakit.NewTable(
		alfakit.NewTextColumn("title").Sortable().Searchable(),
		alfakit.NewTextColumn("status").Badge().Sortable(),
		alfakit.NewTextColumn("updated_at").Sortable(),
	)
}

// Infolist gives the resource a view page.
func (Posts) Infolist(s *alfakit.Scope) *alfakit.Infolist {
	return alfakit.NewInfolist(
		alfakit.NewTextEntry("title"),
		alfakit.NewTextEntry("status").Badge(),
		alfakit.NewTextEntry("body").Prose().ColumnSpanFull(),
	)
}
```

Add it to the panel with `Resource(Posts{})`. Leave out `Infolist` if the resource needs no view page.

## The table's migration

The resource reads an ordinary table. A Laravel Go migration for it, registered in `database/migrations/migrations.go`:

```go
func createPostsTable(ctx context.Context) error {
	return schema.Create(ctx, "posts", func(table *schema.Blueprint) {
		table.ID()
		table.String("title")
		table.Text("body").Nullable()
		table.String("status")
		table.Timestamps()
	})
}
```

```go
var All = []db.Migration{
	// …
	{Name: "2026_12_08_000000_create_posts_table", Run: createPostsTable},
}
```

## A custom page

```go
// Reports is a custom page at /admin/reports.
type Reports struct{}

func (Reports) Slug() string                  { return "reports" }
func (Reports) Title(s *alfakit.Scope) string { return "Reports" }
func (Reports) Content(s *alfakit.Scope) ([]alfakit.Map, error) {
	return []alfakit.Map{alfakit.SchemaBlock(s, alfakit.NewSection("Summary"))}, nil
}
```

Add it with `Page(Reports{})`. See [Panels](panels#pages-and-resources).
