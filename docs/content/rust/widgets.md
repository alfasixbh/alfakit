---
title: Widgets and dashboards in AlfaKit for Laravel Rust
description: Stats, chart, table and custom widgets on a panel dashboard or above a resource's table, with dashboard filters, lazy loading and polling.
php: widgets/overview
---

# Widgets and dashboards in AlfaKit for Laravel Rust

Widgets show stats, charts, tables and custom components in a grid, on the panel's dashboard or above and below a resource's list. A widget is a shared definition; what it shows is computed per request by a loader callback that receives a `WidgetContext`.

## The dashboard

```rust
use std::sync::Arc;

use alfakit::prelude::*;
use laravel::db::{self, col};

pub fn dashboard() -> Dashboard {
    let stats = StatsOverviewWidget::make("post-stats").heading("Posts").columns(3).stats(|_ctx| {
        Box::pin(async move {
            let total = db::table("posts").count().await?;
            let featured = db::table("posts").filter(col("is_featured").eq(true)).count().await?;

            Ok(vec![
                Stat::make("Posts", total).description("All time").description_icon("file-text").chart([3, 5, 2, 8, 6]),
                Stat::make("Featured", featured).color("success").icon("star"),
            ])
        })
    });

    Dashboard::new().columns(2).widgets(vec![Arc::new(stats)])
}
```

Register it with `Panel::dashboard(dashboard())`, or pass widgets straight to `Panel::widgets(vec![...])`. A panel has an empty dashboard until you do; `without_dashboard()` makes the root open the first resource instead.

| Dashboard method                                             | What it does                                           |
| ------------------------------------------------------------ | ------------------------------------------------------ |
| `title("Overview")`                                          | The page title (default "Dashboard")                   |
| `navigation_icon("house")`                                   | The navigation icon                                    |
| `columns(2)`                                                 | Grid columns (a number or per breakpoint)              |
| `widgets(...)`, `header_widgets(...)`, `footer_widgets(...)` | The widgets                                            |
| `filters_form(\|scope\| Form)`                               | A form of filters above the widgets                    |
| `filters_action(\|scope\| Form)`                             | The same form in a slide-over behind a "Filter" button |
| `persists_filters_in_session(true)`                          | Remember the filters                                   |

Widgets read the dashboard's filters with `ctx.page_filter("status")`.

## Widget types

| Widget                | Constructor                          | Loader                                                 |
| --------------------- | ------------------------------------ | ------------------------------------------------------ |
| `StatsOverviewWidget` | `StatsOverviewWidget::make(id)`      | `stats(\|ctx\| ...)` returns `Vec<Stat>`               |
| `ChartWidget`         | `ChartWidget::make(id, "bar")`       | `data(\|ctx\| ...)` returns Chart.js data as JSON      |
| `TableWidget`         | `TableWidget::make(id)`              | `source(...)` and `table(\|scope\| Table)`             |
| `CustomWidget`        | `CustomWidget::make(id, "SalesMap")` | `view_data(\|ctx\| ...)` returns the component's props |

Every widget takes `sort()`, `column_span(2)` (or `"full"`), `lazy(false)` and `visible_when(|scope| ...)`.

### Stats

`Stat::make(label, value)` with `description()`, `description_icon()`, `description_color()`, `color()`, `icon()`, `chart([...])`, `chart_color()` and `url(url, new_tab)`. `polling_interval("30s")` on the widget refreshes it.

### Charts

The chart type is a Chart.js type: `line`, `bar`, `pie`, `doughnut`, `radar`, `polarArea`, `bubble` or `scatter`.

```rust
use serde_json::json;

ChartWidget::make("posts-by-status", "bar")
    .heading("Posts per status")
    .filters([("all", "All time"), ("featured", "Featured only")])
    .data(|ctx| {
        Box::pin(async move {
            let mut query = db::table("posts").filter(col("status").eq("published"));

            if ctx.filter.as_deref() == Some("featured") {
                query = query.filter(col("is_featured").eq(true));
            }

            let published = query.count().await?;

            Ok(json!({ "datasets": [{ "label": "Posts", "data": [published] }], "labels": ["Published"] }))
        })
    })
```

`filters()` adds a select (its value is `ctx.filter`); `filters_form(|scope| Form)` adds a form (values in `ctx.filters`). Also `options(json!({...}))`, `max_height()`, `color()`, `collapsible()`, `empty_when()` with an empty state, and `polling_interval()`.

### Tables

```rust
TableWidget::make("latest-posts")
    .heading("Latest posts")
    .model_labels("post", "posts")
    .source(Arc::new(TableSource::new("posts")))
    .table(|_| {
        Table::new()
            .columns(columns![TextColumn::make("title").searchable().sortable(), TextColumn::make("status").badge()])
            .default_sort("id", "desc")
            .paginated([5])
    })
```

### Custom widgets

`CustomWidget::make("sales-map", "SalesMap")` renders the frontend component `SalesMap`. `view_data()` returns its props as a JSON object:

```rust
use serde_json::json;

CustomWidget::make("sales-map", "SalesMap").column_span(2).view_data(|_ctx| {
    Box::pin(async move { Ok(json!({ "region": "EMEA", "total": 42 })) })
})
```

The installer's entry (`resources/js/alfakit/app.tsx`, or `app.ts` for Vue and Svelte) discovers every file in `resources/js/alfakit/widgets/` and registers it under its file name, so `widgets/SalesMap.tsx` (`.vue`, `.svelte`) is `SalesMap` with no other step; a component from elsewhere goes in `createAlfakit({ components: { SalesMap } })`. The component's default export receives each key of the view data as a prop, plus `widget`, the widget's schema (`CustomWidgetSchema` from `@alfakit/core`: `id`, `component`, `props`, `columnSpan`).

React, `resources/js/alfakit/widgets/SalesMap.tsx`:

```tsx
import type { CustomWidgetSchema } from '@alfakit/core'

export default function SalesMap({
    region,
    total,
    widget,
}: {
    region: string
    total: number
    widget: CustomWidgetSchema
}) {
    return (
        <div className="rounded-xl border p-4" data-widget={widget.id}>
            <p className="text-muted-foreground text-sm">Sales in {region}</p>
            <p className="text-2xl font-semibold">{total}</p>
        </div>
    )
}
```

Vue, `resources/js/alfakit/widgets/SalesMap.vue`:

```vue
<script setup lang="ts">
import type { CustomWidgetSchema } from '@alfakit/core'

defineProps<{ region: string; total: number; widget: CustomWidgetSchema }>()
</script>

<template>
    <div class="rounded-xl border p-4" :data-widget="widget.id">
        <p class="text-muted-foreground text-sm">Sales in {{ region }}</p>
        <p class="text-2xl font-semibold">{{ total }}</p>
    </div>
</template>
```

Svelte, `resources/js/alfakit/widgets/SalesMap.svelte`:

```svelte
<script lang="ts">
    import type { CustomWidgetSchema } from '@alfakit/core'

    let { region, total, widget }: { region: string; total: number; widget: CustomWidgetSchema } =
        $props()
</script>

<div class="rounded-xl border p-4" data-widget={widget.id}>
    <p class="text-muted-foreground text-sm">Sales in {region}</p>
    <p class="text-2xl font-semibold">{total}</p>
</div>
```

Rebuild the frontend (`npm run build`) after adding a component. A widget whose component is not registered shows "Widget component SalesMap is not registered." in its place.

## Widgets on resource pages

A resource's `header_widgets()` and `footer_widgets()` show widgets above and below its list:

```rust
fn header_widgets(&self) -> Vec<Arc<dyn Widget>> {
    vec![Arc::new(StatsOverviewWidget::make("posts-per-status").columns(3).stats(|_| {
        Box::pin(async move { Ok(vec![Stat::make("Drafts", 4).color("gray")]) })
    }))]
}
```

## Lazy loading and polling

Widgets are lazy by default: the first visit sends placeholders and the renderer loads them right after. `lazy(false)` sends a widget with the page. A widget with a polling interval is re-rendered alone on each poll.

`make:alfakit-widget StatsOverview` writes a stats widget to start from (see [Commands](generators)).

The [PHP widgets page](../widgets/overview) describes each option in more depth; the Rust signatures are on [docs.rs](https://docs.rs/alfakit/latest/alfakit/widgets/index.html). The [playground's dashboard](https://github.com/alfasixbh/alfakit-rust/tree/main/playground) is a complete, compiled example of every widget type.
