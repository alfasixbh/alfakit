---
title: Resources in AlfaKit for Laravel Go
description: Describe records in an AlfaKit Go panel with the Resource interface, a data source, and optional interfaces for labels, navigation and access.
php: resources/overview
---

# Resources in AlfaKit for Laravel Go

A resource is a kind of record managed from a panel: a list page (its table), create and edit pages (its form) and, when it has an infolist, a view page. In Go a resource is any type that implements `alfakit.Resource`. The concepts are the same as in PHP's [Resources](../resources/overview); only the shape differs. `make:alfakit-resource Post --generate` writes one from a database table and registers it on the panel (see [Generators](generators)). Every type and method is in the [API reference](https://pkg.go.dev/github.com/alfasixbh/alfakit-go#Resource); the examples come from the [playground](https://github.com/alfasixbh/alfakit-go/tree/main/playground), where the names they use (`Drafts`, `Articles`) are defined.

## The Resource interface

```go
type Resource interface {
	Slug() string            // URL segment: "posts"
	ModelLabel() string      // one record: "post"
	Source() DataSource      // where the records come from
	Form(s *Scope) *Form     // create and edit form
	Table(s *Scope) *Table   // list page table
}
```

A complete resource, from the playground:

```go
// posts is the posts table; `author` is the user who wrote a post.
var posts = alfakit.NewTableSource("posts").
	BelongsTo("author", "users", "author_id", "name")

type Posts struct{}

func (Posts) Slug() string                           { return "posts" }
func (Posts) ModelLabel() string                     { return "post" }
func (Posts) NavigationIcon() string                 { return "file-text" }
func (Posts) NavigationGroup() string                { return "Content" }
func (Posts) GloballySearchableAttributes() []string { return []string{"title"} }
func (Posts) RecordTitleAttribute() string           { return "title" }
func (Posts) Source() alfakit.DataSource             { return posts }

func (Posts) Form(s *alfakit.Scope) *alfakit.Form {
	return alfakit.NewForm(
		alfakit.NewSection("Content",
			alfakit.NewTextInput("title").Required().MaxLength(120),
			alfakit.NewSelect("status").Required().Options(
				alfakit.Option{Value: "draft", Label: "Draft"},
				alfakit.Option{Value: "published", Label: "Published"},
			),
			alfakit.NewTextarea("body").Rows(6).ColumnSpanFull(),
		),
		alfakit.NewSection("Settings",
			alfakit.NewSelect("author_id").Relationship("author", "name").Searchable(),
			alfakit.NewToggle("is_featured"),
		).Columns(2),
	)
}

func (Posts) Table(s *alfakit.Scope) *alfakit.Table {
	return alfakit.NewTable(
		alfakit.NewTextColumn("title").Sortable().Searchable(),
		alfakit.NewTextColumn("author.name").Sortable().Searchable(),
		alfakit.NewTextColumn("status").Badge().Sortable(),
		alfakit.NewTextColumn("updated_at").Sortable(),
	)
}
```

Register it with `Resource(Posts{})` on the panel. The pages are `/admin/posts`, `/admin/posts/create`, `/admin/posts/{record}/edit` and, with an infolist, `/admin/posts/{record}`.

## The scope

`Form` and `Table` run for every request with a `*alfakit.Scope`. Its fields are `Panel`, `User` (an `alfakit.PanelUser`), `Operation` (`alfakit.OperationCreate`, `OperationEdit` or `OperationView`), `Record` (nil on create), `State` (the form state) and `Request`. Use them with ordinary code where PHP would take a closure:

```go
func (Drafts) Form(s *alfakit.Scope) *alfakit.Form {
	if s.Operation == alfakit.OperationCreate {
		return alfakit.NewForm(alfakit.NewWizard( /* steps */ ))
	}
	return alfakit.NewForm( /* tabs */ )
}
```

`s.Get("status")` reads a value of the form state, and `s.Context()` is the request's context.

## Data sources

`Source()` returns an `alfakit.DataSource`: `List`, `Count`, `Find`, `Create`, `Update` and `Delete`. Most resources use `alfakit.NewTableSource(table)`, which reads and writes a database table through Laravel Go's query builder:

```go
var articles = alfakit.NewTableSource("articles").
	Key("id").          // primary key (default "id")
	SoftDeletes().      // deletes set deleted_at
	BelongsTo("author", "users", "author_id", "name")
```

- `BelongsTo(name, table, foreignKey, titleColumn)` lets columns read `author.name` and selects offer the related records.
- `HasMany` and `BelongsToMany` declare the relationships that [relation managers](relation-managers) and nested resources use.
- `WithoutTimestamps()` leaves `created_at` and `updated_at` alone.

Only column names the resource declares reach SQL; search terms and sort requests are bound values or matched against sortable columns. To store records elsewhere (an API, models with their own events), implement `DataSource` yourself. Implement `SoftDeletingSource` (`IsSoftDeleting`, `Restore`, `ForceDelete`) for a trash, and `OptionsSource` for relationship options.

### Casts

Columns are read as the database driver returns them: on SQLite and MySQL a boolean is `0`/`1` and JSON is text. `Cast(column, cast)` decodes a column, like an Eloquent cast:

```go
var orders = alfakit.NewTableSource("orders").
	Cast("is_paid", alfakit.CastBoolean). // 0/1 → false/true
	Cast("items", alfakit.CastJSON).      // JSON text → []any / map[string]any
	Cast("meta", alfakit.CastJSON)
```

Declare `CastBoolean` for boolean columns shown by toggles, icon columns or ternary filters, and `CastJSON` for repeater, builder, key-value and tags columns that a table column, an action handler (`call.Record`) or your own code reads as a list or map (`[]any` / `map[string]any`); without it they get the raw text. The form fields and the `NewKeyValueEntry` and `NewRepeatableEntry` infolist entries read and save JSON either way. `make:alfakit-resource --generate` writes these casts for you, except for JSON columns on SQLite, which it cannot tell from text.

### Records

A record is an `*alfakit.Record`: its `Key` (`any`, an `int64` for an integer `id`) and its `Attributes` (`map[string]any`, the row as the driver returns it after casts). Read it in column callbacks (`c.Record`), action handlers (`call.Record`, `call.Records`) and `s.Record`:

| Field or method        | Returns                                                            |
| ---------------------- | ------------------------------------------------------------------ |
| `record.Get("title")`  | the value (`any`); `Get("author.name")` reads a loaded `BelongsTo` |
| `record.Text("title")` | the value as text, `""` for null or missing                        |
| `record.KeyString()`   | the key as text, as URLs use it (`"7"`)                            |
| `record.Key`           | the key itself (a field)                                           |
| `record.Attributes`    | every attribute (a field)                                          |

Numbers read from the database are `int64` or `float64` (an SQLite integer column gives `int64`), so convert with a type switch rather than `.(int)`, which fails silently with the `v, _ :=` form. A custom `DataSource` builds its records with `alfakit.NewRecord(key, attributes)`; its `Create` and `Update` receive the same types as an action's `call.Data` (see [Types in `call.Data`](actions#types-in-calldata)), so an empty key-value arrives as `alfakit.EmptyKeyValue{}` and a filled one as `map[string]any`.

## Optional interfaces

A resource implements only what it needs; the panel checks for each with a type assertion.

| Interface                          | Method                                              | Default                                                        |
| ---------------------------------- | --------------------------------------------------- | -------------------------------------------------------------- |
| `PluralLabeled`                    | `PluralModelLabel() string`                         | Plural of the model label                                      |
| `NavigationIconed`                 | `NavigationIcon() string`                           | `file-text`                                                    |
| `NavigationGrouped`                | `NavigationGroup() string`                          | No group                                                       |
| `NavigationSorted`                 | `NavigationSort() int`                              | `0`                                                            |
| `NavigationLabeled`                | `NavigationLabel(s *Scope) string`                  | The plural label                                               |
| `NavigationBadged`                 | `NavigationBadge(s *Scope) NavigationBadge`         | No badge                                                       |
| `NavigationHidden`                 | `ShouldRegisterNavigation() bool`                   | Shown                                                          |
| `RecordTitled`                     | `RecordTitleAttribute() string`                     | The record key                                                 |
| `GloballySearchable`               | `GloballySearchableAttributes() []string`           | Not searched                                                   |
| `Authorizer`                       | `Can(ability Ability, s *Scope) bool`               | Everything allowed                                             |
| `Infolisted`                       | `Infolist(s *Scope) *Infolist`                      | No view page                                                   |
| `HeaderActioned`                   | `HeaderActions(page string, s *Scope) []ActionItem` | A "New …" button on the list; View and Delete on the edit page |
| `WizardFormed`                     | `HasWizardForm(s *Scope) bool`                      | Page buttons on every wizard step                              |
| `RelationManaged`                  | `Relations() []*RelationManager`                    | None                                                           |
| `HeaderWidgeted`, `FooterWidgeted` | `HeaderWidgets()`, `FooterWidgets() []Widget`       | None                                                           |
| `NestedResource`                   | `Parent() ParentResource`                           | Top level                                                      |

## Authorisation

`Can` receives one of `alfakit.AbilityViewAny`, `AbilityView`, `AbilityCreate`, `AbilityUpdate` or `AbilityDelete`; for record abilities the scope carries the record. A read-only resource:

```go
type ReadOnlyPosts struct{ Posts }

func (ReadOnlyPosts) Can(ability alfakit.Ability, _ *alfakit.Scope) bool {
	return ability == alfakit.AbilityViewAny || ability == alfakit.AbilityView
}
```

Buttons for denied abilities are hidden and the endpoints refuse them. Your own actions are not covered: give them `AuthorizeAbility(alfakit.AbilityUpdate)` (or `AuthorizeWhen`) to apply `Can` (see [Actions](actions#conditions-authorisation-and-limits)). Gate ability strings and policies are not ported; put the logic in `Can`.

## Not ported

Resource sub-navigation, `ManageRelatedRecords` pages, API resources, record versions and the users resource. See [Feature parity](parity).
