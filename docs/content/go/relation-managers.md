---
title: Relation managers and nested resources in AlfaKit for Laravel Go
description: Manage a record's has-many and many-to-many records from its edit page, and nest a resource under another, in AlfaKit for Laravel Go.
php: resources/relation-managers
---

# Relation managers and nested resources in AlfaKit for Laravel Go

A relation manager is a table of a record's related records under its edit page, with its own create, edit, delete, attach and detach actions in modals. A nested resource gives those records full pages of their own under the parent: `/admin/posts/{post}/comments`. The PHP [Relation managers](../resources/relation-managers) and [Nested resources](../resources/nested-resources) pages explain the concepts in more depth, and the [API reference](https://pkg.go.dev/github.com/alfasixbh/alfakit-go#RelationManager) gives every Go signature. `Posts`, `Comments` and their sources are defined in the [playground](https://github.com/alfasixbh/alfakit-go/tree/main/playground). `make:alfakit-relation-manager Post comments` and `make:alfakit-resource Comment --nested=Post` write either one (see [Generators](generators)).

## Declare the relationships

Relation managers read and write through relationships declared on the parent's [table source](resources#data-sources):

```go
var posts = alfakit.NewTableSource("posts").
	BelongsTo("author", "users", "author_id", "name").
	HasMany("comments", alfakit.NewTableSource("comments"), "post_id", "body").
	BelongsToMany("tags", alfakit.NewTableSource("tags"), "post_tag", "post_id", "tag_id", "name", "note")
```

- `HasMany(name, related, foreignKey, titleColumn...)`: `comments.post_id` points at the post. The optional title column labels the records `NewAssociateAction` offers.
- `BelongsToMany(name, related, pivotTable, foreignPivotKey, relatedPivotKey, titleColumn, pivotColumns...)`: posts and tags are linked through `post_tag`, which also has a `note` column.

Every record a manager touches is read through the parent, so a record that belongs to another parent is not found.

## Relation managers

A resource lists its managers by implementing `Relations()`:

```go
func (Posts) Relations() []*alfakit.RelationManager {
	return []*alfakit.RelationManager{
		alfakit.NewRelationManager("comments").ModelLabels("comment", "comments").RecordTitleAttribute("body").
			Form(func(*alfakit.Scope) *alfakit.Form {
				return alfakit.NewForm(alfakit.NewTextarea("body").Required().MaxLength(500))
			}).
			Table(func(*alfakit.Scope) *alfakit.Table {
				return alfakit.NewTable(alfakit.NewTextColumn("body").Searchable(), alfakit.NewTextColumn("created_at").DateTime().Sortable()).
					HeaderActions(alfakit.NewCreateAction()).
					RecordActions(alfakit.NewEditAction(), alfakit.NewDeleteAction()).
					Paginated(5, 10)
			}),
		alfakit.NewRelationManager("tags").ModelLabels("tag", "tags").RecordTitleAttribute("name").
			Form(func(*alfakit.Scope) *alfakit.Form {
				return alfakit.NewForm(alfakit.NewTextInput("name").Required().MaxLength(40))
			}).
			Table(func(*alfakit.Scope) *alfakit.Table {
				return alfakit.NewTable(alfakit.NewTextColumn("name"), alfakit.NewTextColumn("note")).
					HeaderActions(alfakit.NewAttachAction(false), alfakit.NewCreateAction()).
					RecordActions(alfakit.NewDetachAction())
			}),
	}
}
```

| Option                                         | What it does                                                 |
| ---------------------------------------------- | ------------------------------------------------------------ |
| `NewRelationManager("comments")`               | Manages the relationship of that name on the parent's source |
| `Title("Comments")`                            | Tab and table heading (default: from the relationship name)  |
| `ModelLabels("comment", "comments")`           | Labels in buttons and modals                                 |
| `RecordTitleAttribute("body")`                 | Names a record in modal headings                             |
| `Lazy(false)`                                  | Load the table with the page instead of after it             |
| `Form(func(s) *Form)`, `Table(func(s) *Table)` | The modal form and the table, built per request              |

A manager's table uses the [prebuilt actions](actions#prebuilt-actions), which read the relationship from their context:

| Constructor                                             | Relationship | What it does                                                                                          |
| ------------------------------------------------------- | ------------ | ----------------------------------------------------------------------------------------------------- |
| `NewCreateAction()`                                     | Both         | Creates a related record from the manager's form, with the parent's key set                           |
| `NewEditAction()`                                       | Both         | Edits a related record in a modal                                                                     |
| `NewDeleteAction()`                                     | Both         | Deletes the related record after a confirmation                                                       |
| `NewAssociateAction(multiple)`, `NewDissociateAction()` | Has-many     | Links or unlinks an existing record; unlinking sets the foreign key to `NULL`, so it must be nullable |
| `NewAttachAction(multiple, pivot...)`                   | Many-to-many | Picks records that are not linked yet and links them; `pivot` fields fill pivot columns               |
| `NewDetachAction()`                                     | Many-to-many | Unlinks the record after a confirmation; the record stays                                             |

Attaching a record that is already attached is refused, because the select only offers records that are not linked yet. `NewDetachBulkAction()` and `NewDissociateBulkAction()` work on a selection.

## Nested resources

A resource that implements `Parent()` lives under its parent's records. It has no top-level pages and no navigation item:

```go
type Comments struct{}

func (Comments) Slug() string                 { return "comments" }
func (Comments) ModelLabel() string           { return "comment" }
func (Comments) RecordTitleAttribute() string { return "body" }

// Parent nests the comments under the posts' `comments` relationship.
func (Comments) Parent() alfakit.ParentResource {
	return alfakit.ParentResource{Resource: "posts", Relationship: "comments"}
}

// Source is only used through the post's relationship.
func (Comments) Source() alfakit.DataSource { return alfakit.NewTableSource("comments") }

func (Comments) Form(*alfakit.Scope) *alfakit.Form {
	return alfakit.NewForm(alfakit.NewTextarea("body").Required().MaxLength(500))
}

func (Comments) Table(*alfakit.Scope) *alfakit.Table {
	return alfakit.NewTable(alfakit.NewTextColumn("body").Searchable(), alfakit.NewTextColumn("created_at").DateTime().Sortable())
}
```

Register it on the panel like any resource (`Resource(Posts{}, Comments{})`). Its pages are `/admin/posts/{record}/comments`, `…/comments/create` and `…/comments/{childRecord}/edit`. The `Relationship` must be a `HasMany` declared on the parent's source. Records are read and written through the parent, so a comment of another post returns 404.

Nothing on the parent links to these pages by itself. Add a link with a column URL or a row action on the parent's table, or a header action on the parent's edit page:

```go
func commentsURL(post *alfakit.Record) string {
	return "/admin/posts/" + post.KeyString() + "/comments"
}

func (Posts) Table(s *alfakit.Scope) *alfakit.Table {
	return alfakit.NewTable(
		alfakit.NewTextColumn("title").Searchable().
			URLUsing(func(c *alfakit.Cell) string { return commentsURL(c.Record) }), // the title opens the comments
	).RecordActions(
		alfakit.NewAction("comments").Label("Comments").Icon("message-square").
			URLUsing(func(c *alfakit.ActionContext) string { return commentsURL(c.Record) }),
		alfakit.NewEditAction(),
		alfakit.NewDeleteAction(),
	)
}

func (Posts) HeaderActions(page string, s *alfakit.Scope) []alfakit.ActionItem {
	switch page {
	case "list":
		return []alfakit.ActionItem{alfakit.NewCreateAction()}
	case "edit":
		return []alfakit.ActionItem{
			alfakit.NewAction("comments").Label("Comments").URL(commentsURL(s.Record)),
			alfakit.NewDeleteAction(),
		}
	}
	return nil
}
```

The path starts with the parent panel's path (`/admin`) and the parent resource's slug. Implementing `HeaderActions` replaces the default header buttons on every page, so return the ones you keep (see [Actions](actions#where-actions-go)).

## Differences from PHP

- A manager's component in the schema is `relationManager:<relationship>`, where PHP uses the class name.
- A nested resource's parent breadcrumb opens the parent's edit page; PHP opens its view page.
- Relation groups, sub-navigation, managers on the view page and `ManageRelatedRecords` pages are not ported.

See [Feature parity](parity).
