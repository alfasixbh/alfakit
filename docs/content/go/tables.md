---
title: Tables in AlfaKit for Laravel Go
description: Table columns, filters, search, sorting, pagination, editable cells, groups, summaries and bulk actions in AlfaKit for Laravel Go.
php: tables/columns
---

# Tables in AlfaKit for Laravel Go

A resource's `Table(s)` returns `alfakit.NewTable(columns...)`. The table runs its search, sort, filters and pagination as SQL through the resource's [data source](resources#data-sources). The PHP [Columns](../tables/columns) and [Filters](../tables/filters) pages explain the options in more depth, and the [API reference](https://pkg.go.dev/github.com/alfasixbh/alfakit-go#Table) gives every Go signature. `articleStatuses` (a list of `alfakit.Option`) is defined in the [playground](https://github.com/alfasixbh/alfakit-go/tree/main/playground).

```go
var articles = alfakit.NewTableSource("articles").SoftDeletes().
	BelongsTo("author", "users", "author_id", "name").
	Cast("is_featured", alfakit.CastBoolean)

func (Articles) Table(s *alfakit.Scope) *alfakit.Table {
	return alfakit.NewTable(
		alfakit.NewTextColumn("title").Sortable().Searchable(),
		alfakit.NewTextColumn("author.name").Label("Author").Sortable().Searchable().Placeholder("No author"),
		alfakit.NewSelectColumn("status").Options(articleStatuses...).SelectablePlaceholder(false),
		alfakit.NewToggleColumn("is_featured").Label("Featured"),
		alfakit.NewTextInputColumn("rating").Type("number").
			Rules(alfakit.NewRule("integer", rule.Integer), alfakit.NewRule("max:10", rule.Max(10))).
			Summarize(alfakit.NewSum(), alfakit.NewAverage()),
		alfakit.NewTextColumn("published_at").Label("Published").Date().Sortable().Toggleable(),
		alfakit.NewTextColumn("updated_at").Since().ToggledHiddenByDefault(),
	).
		Filters(
			alfakit.NewSelectFilter("status").Options(articleStatuses...).Multiple(),
			alfakit.NewSelectFilter("author").Relationship("author").HasEmptyOption().EmptyRelationshipOptionLabel("No author"),
			alfakit.NewTernaryFilter("is_featured").Label("Featured"),
			alfakit.NewTrashedFilter(),
		).
		BulkActions(alfakit.NewDeleteBulkAction(), alfakit.NewRestoreBulkAction(), alfakit.NewForceDeleteBulkAction()).
		Groups(alfakit.NewTableGroup("status").Collapsible(), alfakit.NewTableGroup("author.name").Label("Author")).
		Reorderable("sort", "asc").
		ReorderableColumns().
		PaginationPageOptions(5, 10, 25, "all").DefaultPerPage(10).
		Striped()
}
```

## Column types

8 column types are ported.

| Column          | Constructor                      | Notable options                                                                                                                                                                                                                                                     |
| --------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TextColumn      | `NewTextColumn("title")`         | `Badge`, `Color`, `ColorUsing`, `Icon`, `Description`, `Date`, `DateTime`, `Time()`, `Since`, `Money(currency...)`, `InMinorUnits()`, `Numeric`, `Limit`, `Words`, `Markdown`, `HTML`, `Bulleted`, `Copyable`, `Prefix`, `Suffix`, `Placeholder`, `Boolean`, `Wrap` |
| IconColumn      | `NewIconColumn("is_featured")`   | `Boolean`, `TrueIcon`, `FalseIcon`, `TrueColor`, `FalseColor`, `Icon`, `Color`, `Size`                                                                                                                                                                              |
| ImageColumn     | `NewImageColumn("avatar")`       | `DiskURL`, `Circular`, `Square`, `Size`, `Stacked`, `Limit`, `DefaultImageURL`                                                                                                                                                                                      |
| ColorColumn     | `NewColorColumn("color")`        | `Copyable`, `Badge`, `Size`                                                                                                                                                                                                                                         |
| CheckboxColumn  | `NewCheckboxColumn("is_done")`   | Editable: `Disabled`, `Rules`, `AfterStateUpdated`                                                                                                                                                                                                                  |
| ToggleColumn    | `NewToggleColumn("is_featured")` | Editable, plus `OnColor`, `OffColor`, `OnIcon`, `OffIcon`                                                                                                                                                                                                           |
| TextInputColumn | `NewTextInputColumn("rating")`   | Editable, plus `Type`, `Placeholder`, `Prefix`, `Suffix`, `Step`                                                                                                                                                                                                    |
| SelectColumn    | `NewSelectColumn("status")`      | Editable, plus `Options`, `OptionsRelationship`, `Native`, `SearchableOptions`                                                                                                                                                                                      |

`ViewColumn`, column groups and the content layouts (split, stack, grid) are not ported.

## Common column options

Every column has `Label`, `Sortable`, `SortableBy`, `Searchable`, `SearchableIn`, `SearchableIndividually`, `Toggleable`, `ToggledHiddenByDefault`, `Hidden`, `HiddenWhen`, `VisibleWhen`, `VisibleFrom`, `HiddenFrom`, `AlignStart`, `AlignCenter`, `AlignEnd`, `Width`, `Grow(bool)`, `WrapHeader`, `HeaderTooltip`, `Tooltip`, `URL(url)`, `URLUsing(func(c *alfakit.Cell) string)`, `OpenURLInNewTab()`, `Default`, `State`, `GetStateUsing` and `Summarize`.

Callbacks that run per row receive an `*alfakit.Cell` with the `Record`, the `State`, the `Scope` and the row position:

```go
alfakit.NewTextColumn("status").Badge().ColorUsing(func(c *alfakit.Cell) string {
	if c.Text() == "published" {
		return "success"
	}
	return "gray"
})
```

A column named `author.name` reads through a `BelongsTo` relationship of the table source, and sorts and searches through it too.

## Editable columns

`CheckboxColumn`, `ToggleColumn`, `TextInputColumn` and `SelectColumn` save a cell as soon as it changes, through the panel's cell endpoint. The value is validated with the column's `Rules` and the record must pass `Can(AbilityUpdate)`. Saving a cell runs no database transaction.

## Search, sort and pagination

- Columns marked `Searchable()` are searched; every word of the search must match one of them. `SearchPlaceholder`, `SearchDebounce`, `SearchOnBlur`, `Searchable(false)` and `SplitSearchTerms(false)` (search for the whole text instead of each word) tune the search box.
- `DefaultSort("title", "asc")` sets the order; users sort by columns marked `Sortable()`. Requests to sort by anything else are ignored.
- `Paginated(10, 25, 50)` or `PaginationPageOptions(5, 10, 25, "all")` set the page sizes, `DefaultPerPage(10)` the first one, and `Unpaginated()` turns pagination off.
- `PersistSortInSession()`, `PersistFiltersInSession()`, `PersistSearchInSession()` or `PersistInSession()` remember the state between visits.

The state is in the query string as in PHP: `?search=post&sort=title&direction=desc&perPage=25&page=2&filters[status][values][]=draft`.

## Filters

| Filter        | Constructor                       | Notes                                                                 |
| ------------- | --------------------------------- | --------------------------------------------------------------------- |
| Filter        | `NewFilter("featured")`           | A checkbox, `Toggle()`, or a `Form(...)` of its own                   |
| SelectFilter  | `NewSelectFilter("status")`       | `Options`, `Relationship`, `Multiple`, `Searchable`, `HasEmptyOption` |
| TernaryFilter | `NewTernaryFilter("is_featured")` | Yes, no or any; `TrueLabel`, `FalseLabel`, `Nullable`                 |
| TrashedFilter | `NewTrashedFilter()`              | For soft-deleting sources                                             |

A custom filter returns constraints while it is active:

```go
alfakit.NewFilter("featured").Toggle().Query(func(state alfakit.FilterState) []alfakit.Constraint {
	return []alfakit.Constraint{alfakit.Equals("is_featured", true)}
})
```

Constraints are `Equals(column, value)`, `In(column, values...)`, `IsNull`, `IsNotNull`, `Compare(column, ">=", value)`, `Search`, `AllOf`, `AnyOf`, `Not`, `Has` and `CustomConstraint(func(q *db.Query) *db.Query)`. `Default`, `IndicateUsing`, `BaseQuery` and `Hidden` work on every filter; on the table, `FiltersLayout`, `FiltersFormColumns` and `DeferFilters` place the form.

## Row actions

Without `RecordActions`, each row of a resource's table gets View (when the resource has a view page), Edit and Delete, and clicking a row opens its edit page (or the view page when editing is refused). `RecordActions(...)` replaces all three, so list the prebuilt ones you want to keep:

```go
alfakit.NewTable(alfakit.NewTextColumn("title")).
	RecordActions(alfakit.NewEditAction(), alfakit.NewReplicateAction(), alfakit.NewDeleteAction())
```

See [Actions](actions) for writing your own.

## Bulk actions

`Table.BulkActions(...)` takes bulk actions and groups; rows then get checkboxes, and the selection (or every record matching the filters and search) is posted with the action. `NewDeleteBulkAction()`, `NewRestoreBulkAction()` and `NewForceDeleteBulkAction()` are prebuilt; write your own with `NewBulkAction` as described in [Actions](actions#bulk-actions).

## Groups, summaries and reordering

- `Groups(alfakit.NewTableGroup("status").Collapsible())` lets users group rows; `DefaultGroup(alfakit.NewTableGroup("status"), "asc")` groups from the start (the group and a direction).
- `Summarize(alfakit.NewSum(), alfakit.NewAverage(), alfakit.NewCount(), alfakit.NewRange())` on a column adds summaries for the page, the whole filtered table and each group. Summaries have no custom aggregates or formatting.
- `Reorderable("sort", "asc")` lets users drag rows to change a sort column (the Reorder button shows only to users the resource's `Can` allows `AbilityUpdate`); `ReorderableColumns()` lets them reorder columns in the column manager.

## Not ported

Tabs, saved views, simple, cursor and load-more pagination, deferred totals, the spreadsheet, content layouts, `records()` tables, aggregate columns (`counts`, `exists`, `sum`), enum states and remote select-column options. See [Feature parity](parity).
