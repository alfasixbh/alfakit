---
title: Tables in AlfaKit for Laravel Rust
description: Table columns, filters, search, sorting, pagination, grouping, summaries and bulk actions in the alfakit crate.
php: tables/columns
---

# Tables in AlfaKit for Laravel Rust

A resource's `table()` returns a `Table`: columns over the records of its [data source](resources#records-and-data-sources), with search, filters, sort, pagination, selection and actions. The `columns!` and `filters!` macros box each item.

```rust
use alfakit::prelude::*;

fn table(&self, _scope: &Scope) -> Table {
    Table::new()
        .columns(columns![
            TextColumn::make("title").sortable().searchable(),
            TextColumn::make("author.name").label("Author").sortable().searchable().placeholder("No author"),
            TextColumn::make("status").badge().color_using(|cell| match cell.text().as_str() {
                "published" => Some("success".into()),
                _ => Some("gray".into()),
            }),
            ToggleColumn::make("is_featured").label("Featured"),
            TextColumn::make("updated_at").date_time().sortable().toggleable(),
        ])
        .filters(filters![
            SelectFilter::make("status").options([("draft", "Draft"), ("published", "Published")]).multiple(),
            TernaryFilter::make("is_featured").label("Featured"),
            TrashedFilter::make(),
        ])
        .default_sort("updated_at", "desc")
        .paginated([10, 25, 50])
}
```

A column named `author.name` reads the `author` relationship declared with `belongs_to` on the source. Only declared names reach SQL.

## Column types

Eight column types are ported:

| Column            | Example                                                      | Notes                                                                                                |
| ----------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `TextColumn`      | `TextColumn::make("title")`                                  | formatting below; `badge()`, `color()`, `icon()`, `description()`, `copyable()`, `limit()`, `wrap()` |
| `IconColumn`      | `IconColumn::make("is_featured").boolean()`                  | `icon()`, `true_icon()`, `false_color()`, `size()`                                                   |
| `ImageColumn`     | `ImageColumn::make("avatar").circular()`                     | `disk_url()`, `stacked()`, `limit()`, `default_image_url()`; loads `/storage/<path>` (a public disk) |
| `ColorColumn`     | `ColorColumn::make("color").copyable()`                      |                                                                                                      |
| `ToggleColumn`    | `ToggleColumn::make("is_featured")`                          | editable in the row                                                                                  |
| `CheckboxColumn`  | `CheckboxColumn::make("is_done")`                            | editable in the row                                                                                  |
| `TextInputColumn` | `TextInputColumn::make("position").input_type("number")`     | editable in the row                                                                                  |
| `SelectColumn`    | `SelectColumn::make("status").options([("draft", "Draft")])` | editable; `options_relationship()`, `searchable_options()`                                           |

Every column takes `label()`, `sortable()`, `searchable()`, `toggleable()`, `toggled_hidden_by_default()`, `hidden()`, `visible_when()`, `alignment()` (or `align_end()`), `width()`, `url()` / `url_using()`, `tooltip()`, `default()`, `get_state_using()` and `summarize()`.

`TextColumn` formats with `date()`, `date_time()`, `time()`, `since()`, `date_format("d/m/Y")`, `timezone()`, `money("EUR")`, `numeric()`, `decimal_places(2)`, `prefix()`, `suffix()`, `markdown()`, `html()`, `bulleted()`, `list_with_line_breaks()` and `format_state_using()`. Dates, numbers and money follow the request's language and the panel's `currency()` and `timezone()`, or the column's own `locale()`, `money("EUR")` and `timezone()`; `money("")` is the panel's currency.

Editable columns save through the source on change; `rule(|| …)` validates, `disabled_when()` locks rows, and `update_state_using()` saves another way. Saving needs the `Update` ability (see [authorization](resources#authorization)): the cells are disabled on the rows whose record the user may not update, and the Reorder button is hidden when the user may not update.

Not ported: `ViewColumn`, column layouts (`Split`, `Stack`, `Panel`, `Grid`), `ColumnGroup` and relationship aggregates (`counts()`, `sum()`; return them from your data source as attributes instead).

## Filters

| Filter          | Example                                                                  |
| --------------- | ------------------------------------------------------------------------ |
| `SelectFilter`  | `SelectFilter::make("author").relationship("author").has_empty_option()` |
| `TernaryFilter` | `TernaryFilter::make("is_featured").nullable()`                          |
| `TrashedFilter` | `TrashedFilter::make()` (needs `soft_deletes()` on the source)           |
| `Filter`        | a checkbox, a toggle or a form of its own, with your query               |

A custom filter returns `Constraint`s; they apply only while it is active:

```rust
use alfakit::prelude::*; // includes Operator (also at alfakit::source::Operator)
use serde_json::json;

Filter::make("featured")
    .toggle()
    .query(|_state| vec![Constraint::Equals("is_featured".into(), json!(true))]),
Filter::make("expensive")
    .label("Over 100")
    .query(|_state| vec![Constraint::Compare("price".into(), Operator::GreaterThan, json!(100))]),
```

`Constraint` has `Equals`, `In`, `Search`, `Null`, `NotNull`, `Compare(column, Operator, value)`, `All`, `Any`, `Not`, `Has` (a related record exists) and `Custom` (any change to the query builder). `Operator` is in the prelude (and at `alfakit::source::Operator`): `NotEquals`, `LessThan`, `LessThanOrEquals`, `GreaterThan`, `GreaterThanOrEquals`. The table places its filters with `filters_layout()`, `filters_form_columns()` and `defer_filters()`. The PHP query builder filter and its constraints are not ported.

## Search, sort and pagination

- **Search:** `searchable()` on a column adds it to the table's search; the column method `searchable_in(["title", "body"])` searches other columns for it (`TextColumn::make("name").searchable_in(["first_name", "last_name"])`); `searchable_individually(true)` gives the column a search box of its own and keeps it in the table's search (`false`: only its own box). `search_placeholder()`, `search_debounce()`, `search_on_blur()` and `split_search_terms(true)` tune it.
- **Sort:** `sortable()` (or `sortable_by([...])`), `default_sort("id", "desc")`, `reorderable("position", "asc")` for drag-and-drop order.
- **Pagination:** `paginated([10, 25, 50])`, `default_per_page(25)`, `unpaginated()`, `extreme_pagination_links()`.
- **Persistence:** `persist_filters_in_session()`, `persist_search_in_session()`, `persist_sort_in_session()`, or all with `persist_in_session()`.

## Grouping and summaries

```rust
use alfakit::tables::Group;

Table::new()
    .columns(columns![
        TextColumn::make("title"),
        TextColumn::make("total").money("EUR").summarize([Sum::make().label("Total"), Average::make()]),
    ])
    .groups(vec![Group::make("status").label("Status")])
    .default_group(Group::make("status"), None)
```

The summarizers are `Count`, `Sum`, `Average` and `Range`, computed by the data source. `summaries(page, all_table)` chooses whether page and whole-table rows show. The prelude's `Group` is the layout component, so import the table's as `alfakit::tables::Group`.

## Record and bulk actions

A resource's table without `record_actions()` gets View (when the resource has an infolist), Edit and Delete in each row; setting `record_actions()` replaces them. `record_actions()` adds actions to each row, `header_actions()` above the table, `bulk_actions()` to the selection toolbar:

```rust
Table::new()
    .record_actions(vec![
        ActionItem::from(ViewAction::make()),
        ActionItem::from(EditAction::make()),
        ActionItem::from(DeleteAction::make()),
    ])
    .bulk_actions([
        ActionItem::from(DeleteBulkAction::make()),
        BulkActionGroup::make([RestoreBulkAction::make(), ForceDeleteBulkAction::make()]).into(),
    ])
```

A bulk action of your own is `BulkAction::make(name)` (or `Action::make(name).bulk()`); a plain `Action::make()` given to `bulk_actions()` or `grouped_bulk_actions()`, alone or in a group, runs as a bulk action too. Its handler receives the selected records in `call.records`:

```rust
Table::new().bulk_actions([
    ActionItem::from(DeleteBulkAction::make()),
    ActionItem::from(
        BulkAction::make("feature")
            .label("Mark featured")
            .icon("star")
            .requires_confirmation()
            .action(|call| {
                Box::pin(async move {
                    for record in &call.records {
                        let mut values = serde_json::Map::new();
                        values.insert("is_featured".into(), serde_json::json!(true));
                        call.source.update(record.key.clone(), values).await?;
                    }

                    Ok(ActionOutcome::notify(format!("Featured {} posts", call.records.len())))
                })
            }),
    ),
])
```

Each selected record is authorised one by one. `selectable(false)`, `max_selectable_records()` and `check_if_record_is_selectable_using()` control selection. See [Actions](actions) for writing handlers.

Also on the table: `heading()`, `description()`, `striped()`, `poll("10s")`, `empty_state_heading()`, `record_url()` and `record_classes()`. The [PHP column reference](../tables/columns) has more detail on each option; the [API reference on docs.rs](https://docs.rs/alfakit/latest/alfakit/tables/index.html) has the Rust signatures.
