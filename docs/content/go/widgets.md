---
title: Widgets and dashboards in AlfaKit for Laravel Go
description: Stats, chart, table and custom widgets on the dashboard and on resource pages in AlfaKit for Laravel Go, with dashboard filters.
php: widgets/overview
---

# Widgets and dashboards in AlfaKit for Laravel Go

Widgets are cards of figures, charts or tables. They sit on the panel's dashboard and above or below a resource's list. The data is loaded in Go for each request, and lazy widgets load after the page. The PHP [Widgets](../widgets/overview) and [Dashboards](../widgets/dashboards) pages explain the concepts in more depth. `make:alfakit-widget StatsOverview` writes a stats widget and puts it on the dashboard (see [Generators](generators)).

Every widget has an id, given to its constructor. PHP derives the id from the class name; here you choose it, and it names the widget's lazy-load and polling target and its query string keys.

## Widget types

| Widget         | Constructor                                | Data                                                               |
| -------------- | ------------------------------------------ | ------------------------------------------------------------------ |
| Stats overview | `NewStatsOverviewWidget("post-stats")`     | `Stats(func(ctx *alfakit.WidgetContext) ([]*alfakit.Stat, error))` |
| Chart          | `NewChartWidget("posts-by-status", "bar")` | `Data(func(ctx *alfakit.WidgetContext) (any, error))`              |
| Table          | `NewTableWidget("latest-posts")`           | `Source(...)` and `Table(func(s *alfakit.Scope) *alfakit.Table)`   |
| Custom         | `NewCustomWidget("sales-map", "SalesMap")` | `ViewData(func(ctx *alfakit.WidgetContext) (alfakit.Map, error))`  |

Every widget has `Sort(n)`, `Lazy(false)` (widgets are lazy by default), `ColumnSpan(span)` and `VisibleWhen(condition)`. Chart types are `line`, `bar`, `pie`, `doughnut`, `radar`, `polarArea`, `bubble` and `scatter`. A custom widget renders a component you register with `createAlfakit({ components })`.

## Stats

```go
import (
	alfakit "github.com/alfasixbh/alfakit-go"
	"go.laravel.com/db"
)

func postStats() *alfakit.StatsOverviewWidget {
	return alfakit.NewStatsOverviewWidget("post-stats").Heading("Posts").PollingInterval("30s").Columns(3).
		Stats(func(ctx *alfakit.WidgetContext) ([]*alfakit.Stat, error) {
			total, err := db.Table("posts").Count(ctx.Context())
			if err != nil {
				return nil, err
			}
			return []*alfakit.Stat{
				alfakit.NewStat("Posts", total).Description("All time").DescriptionIcon("file-text").Color("primary").Chart(3, 5, 2, 8, 6),
			}, nil
		})
}
```

A stat has `Description`, `DescriptionIcon`, `DescriptionColor`, `Color`, `Icon`, `Chart(values...)`, `ChartColor` and `URL`.

## Charts

`Data` returns Chart.js data. `Filters(options...)` adds a select above the chart; its value is `ctx.Filter`:

```go
alfakit.NewChartWidget("posts-by-status", "bar").Heading("Posts per status").
	Filters(alfakit.Option{Value: "all", Label: "All time"}, alfakit.Option{Value: "featured", Label: "Featured only"}).
	Data(func(ctx *alfakit.WidgetContext) (any, error) {
		query := db.Table("posts")
		if ctx.Filter == "featured" {
			query = query.WhereEq("is_featured", true)
		}
		count, err := query.Count(ctx.Context())
		if err != nil {
			return nil, err
		}
		return alfakit.Map{"datasets": []alfakit.Map{{"label": "Posts", "data": []int{count}}}, "labels": []string{"Posts"}}, nil
	})
```

Charts also have `Options`, `MaxHeight`, `Color`, `Collapsible`, `FiltersForm`, `EmptyWhen` and the `EmptyState…` options.

## Tables

```go
alfakit.NewTableWidget("latest-posts").Heading("Latest posts").ModelLabels("post", "posts").
	Source(alfakit.NewTableSource("posts")).
	Table(func(*alfakit.Scope) *alfakit.Table {
		return alfakit.NewTable(alfakit.NewTextColumn("title").Searchable().Sortable(), alfakit.NewTextColumn("status").Badge()).
			DefaultSort("id", "desc").Paginated(5)
	})
```

Table widgets search, sort and paginate like resource tables. Row actions inside widgets are not ported.

## The dashboard

The panel's root is a dashboard. Replace the default one with `Dashboard`:

```go
func Dashboard() *alfakit.Dashboard {
	return alfakit.NewDashboard().Columns(2).
		Widgets(postStats(), postsByStatus(), latestPosts()).
		FiltersForm(statusFilter)
}

func statusFilter(*alfakit.Scope) *alfakit.Form {
	return alfakit.NewForm(alfakit.NewSelect("status").Options(
		alfakit.Option{Value: "draft", Label: "Draft"},
		alfakit.Option{Value: "published", Label: "Published"},
	))
}

var Panel = alfakit.NewPanel[models.User]("admin").Dashboard(Dashboard())
```

- `FiltersForm` shows a filters form above the widgets; `FiltersAction` opens it in a slide-over instead. Widgets read the values with `ctx.PageFilter("status")` (or `ctx.PageFilters`).
- `PersistsFiltersInSession(false)` keeps the filters in the URL (`?filters[status]=draft`) so a filtered view can be shared.
- `Title`, `NavigationIcon`, `NavigationSort`, `HeaderWidgets`, `FooterWidgets` and `Content` change the page.
- `Panel.Widgets(...)` sets the default dashboard's widgets; `WithoutDashboard()` opens the first resource instead.

## Widgets on resource pages

A resource that implements `HeaderWidgets() []alfakit.Widget` or `FooterWidgets() []alfakit.Widget` shows them above or below its list:

```go
func (Posts) FooterWidgets() []alfakit.Widget {
	return []alfakit.Widget{postsPerStatus()}
}
```

## Not ported

One dashboard per panel, at its root. Realtime (`live()`), customizable dashboards, page table widgets, `canView()` from policies, and actions inside widgets (a table widget's rows and a chart's empty-state buttons are links only) are not ported. See [Feature parity](parity).
