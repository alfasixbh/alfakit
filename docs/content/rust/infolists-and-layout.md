---
title: Infolists and layout in AlfaKit for Laravel Rust
description: Layout components for forms and infolists (Section, Grid, Tabs, Wizard and more), infolist entries, the resource view page and value formatting.
php: infolists/overview
---

# Infolists and layout in AlfaKit for Laravel Rust

Layout components arrange fields and entries and hold no state. They work in forms, infolists, action modals and filter forms alike. An infolist shows a record read-only, as entries, on the resource's view page.

## Layout components

```rust
use alfakit::prelude::*;

Form::new().schema(schema![
    Section::make("Post").description("What readers see.").icon("heroicon-o-document-text").schema(schema![
        TextInput::make("title").required().max_length(120),
        Textarea::make("body"),
    ]),
    Section::make("Publishing").aside().schema(schema![
        Select::make("status").options([("draft", "Draft"), ("published", "Published")]),
        Toggle::make("is_featured"),
    ]),
])
```

| Component                       | Constructor                                             | Notes                                                                                                                                                   |
| ------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Section`                       | `Section::make("Heading")`                              | `description()`, `icon()`, `collapsible()`, `collapsed()`, `aside()`, `compact()`, `header_actions()`, `footer_actions()`; `Section::untitled()`        |
| `Grid`                          | `Grid::make(3)`                                         | children with `schema()`                                                                                                                                |
| `Group`                         | `Group::make(schema![...])`                             | no visual frame                                                                                                                                         |
| `Fieldset`                      | `Fieldset::make("Address")`                             | `contained(false)`                                                                                                                                      |
| `FusedGroup`                    | `alfakit::layout::FusedGroup::make(schema![...])`       | fields joined into one control (not in the prelude)                                                                                                     |
| `Tabs`, `Tab`                   | `Tabs::make("Post").tabs(vec![Tab::make("Content")])`   | `vertical()`, `contained()`, `persist_tab_in_query_string("tab")`, `persist_tab("local")`; `Tab::badge()`, `icon()`                                     |
| `Wizard`, `Step`                | `Wizard::make(vec![Step::make("Content")])`             | `skippable()`, `start_on_step()`, `submit_action_label()`, `persist_step_in_query_string("step")`; each step is validated on the server before the next |
| `Flex` (and `Split`)            | `Flex::make(schema![...])`                              | `from("md")`, `vertically_align_center()`                                                                                                               |
| `Callout`                       | `Callout::make("Heads up").warning()`                   | `description()`, `actions()`                                                                                                                            |
| `EmptyState`                    | `EmptyState::make("No invoices")`                       | `description()`, `icon()`, `actions()`                                                                                                                  |
| `Text`, `Html`, `Icon`, `Image` | `Text::make("Revenue is up.")`, `Image::make(url, alt)` | content without state; `Html` is sanitised unless you pass an `HtmlString`                                                                              |
| `Placeholder`                   | `Placeholder::make("total").content("42")`              | a labelled value                                                                                                                                        |
| `UnorderedList`                 | `UnorderedList::of_texts(["One", "Two"])`               |                                                                                                                                                         |
| `View`                          | `View::make("map-picker").props(json!({...}))`          | a component registered in the frontend                                                                                                                  |
| `SchemaActions`                 | `SchemaActions::make(vec![Action::make("refresh")])`    | a row of actions (PHP's `Actions`)                                                                                                                      |

Every layout component takes `columns()`, `column_span()`, `column_span_full()`, `hidden()`, `hidden_when(|scope| ...)`, `visible_on([Operation::Edit])`, `hidden_on([...])`, `extra_attributes()` and `key()`. Group, Section, Fieldset, Tab and Step take `state_path()` and `relationship()` to nest their fields' state.

Keys are generated from each component's place in the tree (`section-0`, `tabs-0.tab-1`) as in PHP. The open tab and a collapsed section are not remembered on their own: keep the tab in the URL with `persist_tab_in_query_string("tab")` (`?tab=publishing`) or in the browser with `persist_tab("local")` (or `"session"`), a wizard's step with `persist_step_in_query_string("step")`, and a section's collapsed state with `Section::make("Extras").collapsible().persist_collapsed()`. `defer_loading()` is accepted but the children are always sent with the page. Set `id()` when headings repeat, since the storage key comes from it.

### Tabs and wizards

The playground's drafts resource uses a wizard to create and tabs to edit:

```rust
fn form(&self, scope: &Scope) -> Form {
    let content = || schema![TextInput::make("title").required().max_length(120), Textarea::make("body")];

    if scope.operation == Some(Operation::Create) {
        return Form::new().schema(schema![Wizard::make(vec![
            Step::make("Content").description("Title and text").schema(content()),
            Step::make("Publishing").schema(schema![Toggle::make("is_featured")]),
        ])]);
    }

    Form::new().schema(schema![Tabs::make("Draft").tabs(vec![
        Tab::make("Content").schema(content()),
        Tab::make("Publishing").badge("2").schema(schema![Toggle::make("is_featured")]),
    ])])
}

fn has_wizard(&self, page: &str) -> bool {
    page == "create"
}
```

`has_wizard(page)` (`false` by default) says that a page's form (`"create"` or `"edit"`) is a wizard, as PHP's `HasWizard` create pages: the page's Create, Create & create another and Cancel buttons (Save on the edit page) show only on the wizard's last step, so the record can't be saved before every step was seen. A `Wizard` in the form of a page that returns `false` keeps the page's buttons on every step.

## Infolist entries

```rust
fn infolist(&self, _scope: &Scope) -> Option<Infolist> {
    let statuses = vec![
        EnumCase::new("draft", "Draft").color("gray").icon("pencil"),
        EnumCase::new("published", "Published").color("success").icon("circle-check"),
    ];

    Some(Infolist::new().columns(2).schema(schema![
        TextEntry::make("title").weight("bold"),
        TextEntry::make("author.name").label("Author"),
        TextEntry::make("status").badge().enum_cases(statuses),
        IconEntry::make("is_featured").boolean(),
        TextEntry::make("created_at").date_time(None),
        TextEntry::make("updated_at").since().date_time_tooltip(None),
        // `body` holds a RichEditor's HTML: html(true) renders it, sanitised.
        TextEntry::make("body").html(true).column_span_full().placeholder("No body"),
    ]))
}
```

| Entry             | Example                                                                                          |
| ----------------- | ------------------------------------------------------------------------------------------------ |
| `TextEntry`       | `TextEntry::make("title")`                                                                       |
| `IconEntry`       | `IconEntry::make("is_featured").boolean()`                                                       |
| `ImageEntry`      | `ImageEntry::make("avatar").circular().base_url("/storage")`                                     |
| `ColorEntry`      | `ColorEntry::make("color").copyable()`                                                           |
| `KeyValueEntry`   | `KeyValueEntry::make("meta").key_label("Name")` (needs `cast("meta", Cast::Json)` on the source) |
| `CodeEntry`       | `CodeEntry::make("payload").grammar("json")`                                                     |
| `RepeatableEntry` | `RepeatableEntry::make("items").schema(schema![TextEntry::make("name")])`                        |
| `ViewEntry`       | `ViewEntry::make("map").component("map-view")`                                                   |

`KeyValueEntry` and `RepeatableEntry` need an object or a list: on SQLite and MySQL a JSON column reads as text, so declare it on the source with `.cast("meta", Cast::Json)` (`make:alfakit-resource --generate` does this for columns it sees as JSON), or the entry shows its placeholder. `ImageEntry` loads `/storage/<path>` by default, so its files belong on the public disk (see [File uploads](forms#file-uploads)).

Entries share `label()`, `placeholder()`, `helper_text()`, `hint()`, `tooltip()`, `url()`, `state()`, `state_using()`, `default()`, `column_span()` and the visibility methods. `EnumCase` stands in for PHP enums: a value with a label, colour and icon, used by `enum_cases()` on `TextEntry` and `IconEntry`.

## View page

A resource whose `infolist()` returns `Some` gets a view page at `/{panel}/{slug}/{record}`. It needs the `View` ability; its header has an edit button (when `Update` is allowed) followed by your `header_actions("view", scope)`. Add `ViewAction::make()` to the table's record actions to link rows to it. Relationships read by entries (`author.name`) are loaded with the record. Without an infolist there is no view page.

## Formatting

`TextEntry` formats with `date(None)`, `date_time(None)`, `time(None)` (or a PHP date format such as `Some("d/m/Y")`), `iso_date(None)`, `since()`, `money(Some("EUR"))`, `numeric(Some(2))`, `limit(50)`, `words(10)`, `prefix()`, `suffix()`, `html(true)` (sanitised), `bulleted()`, `list_with_line_breaks()`, `boolean()`, `badge()`, `copyable()` and `format_state_using(|item| ...)`. Values follow the request's language and the panel's `currency()` and `timezone()`, unless the entry sets its own; dates use the language's month and day names (see [Languages](authentication#translations)).

Differences from PHP: `markdown()` is not rendered yet (the HTML flag is sent, the text is not converted), `translateLabel()` is not ported, and relationship aggregates (`counts()`, `sum()`) must come from the data source as attributes. Note the signatures differ from `TextColumn`'s: entries take an `Option` (`date_time(None)`, `money(None)`), columns do not (`date_time()`, `money("EUR")`).

The [PHP infolists page](../infolists/overview) and [form layout page](../forms/layout) cover each component in more depth; the Rust signatures are on [docs.rs](https://docs.rs/alfakit/latest/alfakit/infolists/index.html).
