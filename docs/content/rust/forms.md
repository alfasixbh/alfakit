---
title: Forms in AlfaKit for Laravel Rust
description: Every form field ported to the alfakit crate, with common options, validation, live fields, file uploads, repeaters, builders and rich editors.
php: forms/fields
---

# Forms in AlfaKit for Laravel Rust

A resource's `form()` returns a `Form`: fields and [layout components](infolists-and-layout) in a grid. Each field sends the same JSON as its PHP class, validates on the server with Laravel Rust's validator and saves through the resource's [data source](resources#records-and-data-sources).

```rust
use alfakit::forms::*;
use alfakit::prelude::*;

fn form(&self, _scope: &Scope) -> Form {
    Form::new().columns(2).schema(schema![
        TextInput::make("title").required().max_length(120),
        Select::make("status").options([("draft", "Draft"), ("published", "Published")]).required(),
        Toggle::make("is_featured"),
        Textarea::make("body").rows(6).column_span_full(),
    ])
}
```

Import the fields with `use alfakit::forms::*;` (the prelude exports only the common ones). The `schema!` macro boxes each component.

## Field types

25 field types are ported. Each is built with `make(name)`, where the name is the state path (`author.name` nests).

| Field              | Example                                                              | Notes                                                                                                                                                |
| ------------------ | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TextInput`        | `TextInput::make("email").email()`                                   | `password()`, `revealable()`, `numeric()`, `integer()`, `tel()`, `url()`, `mask()`, `prefix()`, `suffix_icon()`, `datalist()`                        |
| `Textarea`         | `Textarea::make("summary").rows(3).autosize()`                       | `min_length()`, `max_length()`, `trim()`                                                                                                             |
| `Select`           | `Select::make("status").options([("draft", "Draft")])`               | `searchable()`, `multiple()`, `preload()`, `option_groups()`, `native(bool)`; `relationship("category")` reads a `belongs_to` declared on the source |
| `Checkbox`         | `Checkbox::make("accepted").accepted()`                              | `inline(true)`, `declined()`                                                                                                                         |
| `Toggle`           | `Toggle::make("is_active")`                                          | `on_icon()`, `off_icon()`, `on_color()`, `off_color()`                                                                                               |
| `CheckboxList`     | `CheckboxList::make("tags").options([("rust", "Rust")]).columns(3)`  | `searchable()`, `bulk_toggleable()`                                                                                                                  |
| `Radio`            | `Radio::make("kind").options([("article", "Article")]).inline()`     | `boolean()`, `descriptions()`                                                                                                                        |
| `ToggleButtons`    | `ToggleButtons::make("priority").options([("low", "Low")]).inline()` | `multiple()`, `colors()`, `icons()`, `grouped()`                                                                                                     |
| `Hidden`           | `Hidden::make("token").default("showcase")`                          |                                                                                                                                                      |
| `DatePicker`       | `DatePicker::make("published_on")`                                   | `format()`, `display_format()`, `min_date()`, `max_date()`, `native(bool)`, `timezone()` (default: the panel's)                                      |
| `DateTimePicker`   | `DateTimePicker::make("published_at").seconds(false)`                | the `DatePicker` options with a time                                                                                                                 |
| `TimePicker`       | `TimePicker::make("starts_at")`                                      | `hours_step()`, `minutes_step()`                                                                                                                     |
| `ColorPicker`      | `ColorPicker::make("color").rgb()`                                   | `hex()`, `rgba()`, `hsl()`                                                                                                                           |
| `OneTimeCodeInput` | `OneTimeCodeInput::make("code").length(4)`                           | `submit_on_completion()`                                                                                                                             |
| `CodeEditor`       | `CodeEditor::make("snippet").language("json")`                       | `line_numbers(false)`, `wrap()`, `max_length()`                                                                                                      |
| `MoneyInput`       | `MoneyInput::make("amount").currency("EUR")`                         | stores a decimal string (`"12.50"`), or integer cents with `minor_units()`; see [Money](#money)                                                      |
| `Slider`           | `Slider::make("rating").range(0, 100).step(10)`                      | `multiple()`, `tooltips(true)`, `pips()`                                                                                                             |
| `TagsInput`        | `TagsInput::make("keywords").suggestions(["alpha", "beta"])`         | `separator(",")` stores a string, `reorderable()`                                                                                                    |
| `KeyValue`         | `KeyValue::make("meta").key_label("Name")`                           | `value_label()`, `editable_keys(false)`                                                                                                              |
| `IconPicker`       | `IconPicker::make("icon").sets(["lucide"])`                          | `allowed_icons()`, `exclude()`                                                                                                                       |
| `FileUpload`       | `FileUpload::make("cover").image().directory("covers")`              | see [File uploads](#file-uploads)                                                                                                                    |
| `Repeater`         | `Repeater::make("items").schema(schema![...])`                       | see [Repeaters and builders](#repeaters-and-builders)                                                                                                |
| `Builder`          | `Builder::make("blocks").blocks(vec![Block::make("heading")])`       | blocks are `Block`                                                                                                                                   |
| `RichEditor`       | `RichEditor::make("body_html")`                                      | see [Rich and Markdown editors](#rich-and-markdown-editors)                                                                                          |
| `MarkdownEditor`   | `MarkdownEditor::make("body_markdown")`                              |                                                                                                                                                      |

Not ported: `ModalTableSelect` and `MorphToSelect` (see [parity](parity#not-ported-yet)). PHP enum options become explicit `(value, label)` pairs.

A `Select` shows an empty "-" option first, which clears the value, even when the field is `required()` (the required rule then refuses it on save); `selectable_placeholder(false)` removes it and `placeholder("Pick one")` renames it.

The [API reference on docs.rs](https://docs.rs/alfakit/latest/alfakit/forms/index.html) lists every field method with its arguments.

## Common options

Every field has: `label()`, `hidden_label()`, `placeholder()`, `helper_text()`, `hint()`, `hint_icon()`, `hint_color()`, `default()`, `required()`, `disabled()`, `read_only()`, `hidden()`, `autofocus()`, `inline_label()`, `column_span()`, `column_span_full()`, `column_start()`, `extra_attributes()`, `extra_input_attributes()`, `extra_field_wrapper_attributes()`, `dehydrated(false)`, `format_state_using()`, `dehydrate_state_using()`, the content slots `above_label()`, `below_label()`, `above_content()`, `below_content()`, and the field actions `prefix_action()`, `suffix_action()`, `hint_action()`.

Conditions take the scope instead of a PHP closure: `required_when()`, `disabled_when()`, `read_only_when()`, `hidden_when()`, `visible_when()`, each with `|scope| ...`; and `visible_on()`, `hidden_on()`, `disabled_on()` with one `Operation`:

```rust
TextInput::make("slug").disabled_on(Operation::Edit)
```

Text fields take `translatable(["en", "ar"])`: the state becomes a map of locale to text, edited once per language.

## Validation

Type rules come from the field (`email()`, `numeric()`, `max_length(120)`, `min_value(0)`, the options of a `Select`), and `required()` adds `required`. Add any Laravel Rust rule with `rule()`, or `named_rule()` to give it a name in messages:

```rust
use laravel::validation::Rule;

TextInput::make("website").url().rule(|| Rule::starts_with(["https://"]))
```

Messages are Laravel's in the request's language and name the field by its label (see [Validation messages](authentication#validation-messages)). Hidden and disabled fields are not validated or saved; read-only and disabled fields keep the server's value whatever the browser sends. Errors come back to the form through the panel's session. A `NOT NULL`, unique, foreign key or check violation from the database during a save shows a danger notification ("The record could not be processed.") and keeps the form open with its values, instead of a server error; the error is still logged. Validate in the form to get a message on the field. See the [PHP validation page](../forms/validation).

### Unique values

`unique(table, column)` refuses a value that another row of `table` already has in `column`, with Laravel's "has already been taken" message on the field:

```rust
TextInput::make("slug").required().max_length(255).unique("posts", "slug"),
```

On the edit page the record being edited is ignored (by its `id`), so it saves with its own value, as PHP's `unique(ignoreRecord: true)`. The value is compared as text. In action modals (a table row's Edit action, a relation manager's create and edit modals) the form is built in the page's scope, so there no record is ignored: editing a record in a modal with its own unchanged value is refused. `make:alfakit-resource --generate` writes `unique()` for text, email and URL columns that have a unique index.

For a modal, another key column, a typed value or extra conditions, write the rule yourself with Laravel Rust's `Rule::unique_in` and `named_rule()`, and skip the record being edited, which is in `scope.record` on the edit page (and `None` on the create page):

```rust
use alfakit::prelude::*;
use laravel::prelude::DatabaseRules;
use laravel::validation::Rule;

fn form(&self, scope: &Scope) -> Form {
    // The edited record's key; `None` on the create page, where nothing is skipped.
    let editing = scope.record.as_ref().and_then(|record| record.key.as_i64());

    Form::new().schema(schema![
        TextInput::make("title").required(),
        TextInput::make("slug").required().max_length(255).named_rule("unique", move || {
            Rule::unique_in::<String>("posts", "slug").ignore(editing).into()
        }),
    ])
}
```

`unique_in::<T>(table, column)` names the column's type (`String` here). For a table keyed by text (a UUID), skip with `record.key_string()` instead of `as_i64()`. `exists_in::<T>(table, column)` checks the opposite. Without any unique rule, a duplicate reaches the database's unique index: the save is refused with a danger notification ("The record could not be processed.") and the form stays open with its values, but no message names the field.

## Reactivity

`live()` re-renders the form on the server when the field changes (`live_on_blur()`, `live_debounce(750)` for text). The form is rebuilt for the new state, so a condition reads it with `scope.get(path)`:

```rust
use serde_json::json;

fn form(&self, scope: &Scope) -> Form {
    let published = scope.get("status") == Some(&json!("published"));

    Form::new().schema(schema![
        Select::make("status").options([("draft", "Draft"), ("published", "Published")]).live(),
        DateTimePicker::make("published_at").visible_when(move |_| published).required_when(move |_| published),
    ])
}
```

`after_state_updated()` makes the field live and runs a callback with a `StateUpdate`: `value()` and `old` are the new and previous value, `get(path)` and `set(path, value)` read and change other fields (PHP's `$get` and `$set`; paths are relative to the field's container, `/` makes them absolute):

```rust
TextInput::make("title").live_on_blur().after_state_updated(|update| {
    let slug = update.value().as_str().unwrap_or_default().to_lowercase().replace(' ', "-");
    update.set("slug", slug);
})
```

## File uploads

`FileUpload` uploads each file to a temporary place first (`POST /{panel}/_alfakit/uploads`, with a signed upload policy), then moves it to the field's disk and directory when the form is saved. The state is a list of paths (one path for a single file).

```rust
FileUpload::make("cover").image().disk("public").directory("covers"),
FileUpload::make("attachments")
    .multiple()
    .directory("attachments")
    .max_files(3)
    .max_size(2048)
    .accepted_file_types(["application/pdf", "text/plain"]),
```

Other options: `avatar()`, `min_files()`, `min_size()`, `downloadable()`, `openable()`, `reorderable()`, `image_editor()`, `image_crop_aspect_ratio()`, `panel_layout()`. Without `disk()`, files go to the application's default disk (`FILESYSTEM_DISK`, `local` in the starter: `storage/app/private`), which the browser cannot load. `storeFileNamesIn()` and custom URL callbacks are not ported.

Images that a page shows (previews in the form, `ImageColumn`, `ImageEntry`) need a public disk: use `.disk("public")`, whose files are served under `/storage` (`covers/photo.png` is `/storage/covers/photo.png`). `make:alfakit-resource --generate` writes `.disk("public")` on the image fields it generates. Keep private files (`attachments` above) on a private disk with `downloadable()`.

## Money

`MoneyInput` stores a decimal string with the currency's decimals (`"12.50"`), which fits a `decimal(10, 2)` column (`table.decimal("price", 10, 2)` in a migration). With `minor_units()` it stores an integer of the currency's smallest unit (`1250` cents), for an integer column. Show the stored value with the matching column or entry:

```rust
MoneyInput::make("price").currency("EUR"),                 // "12.50"
MoneyInput::make("price_cents").currency("EUR").minor_units(), // 1250

TextColumn::make("price").money("EUR"),                    // a decimal amount
TextColumn::make("price_cents").money("EUR").divide_by(100.0), // cents
TextEntry::make("price_cents").money(Some("EUR")).in_minor_units(),
```

`money("")` on a column, and `money(None)` on an entry, use the panel's `currency()`. The currency sets the decimals: `"BHD"` stores three (`"12.500"`), `"JPY"` none.

## Repeaters and builders

A `Repeater` is a list of items with the same fields; a `Builder` is a list of typed blocks (`{type, data}`). Both are stored as JSON in one column. Item fields use paths relative to the item, and conditions inside an item read its siblings with `scope.get("name")`.

```rust
Repeater::make("items")
    .schema(schema![TextInput::make("name").required(), TextInput::make("qty").integer()])
    .min_items(1)
    .collapsible()
    .item_label(|state, _| state.get("name").and_then(|name| name.as_str()).map(str::to_owned)),

Builder::make("blocks").blocks(vec![
    Block::make("heading").icon("heroicon-o-h1").schema(schema![TextInput::make("text").required()]),
    Block::make("paragraph").schema(schema![Textarea::make("body")]),
]),
```

Both take `max_items()`, `addable(false)`, `deletable(false)`, `reorderable(false)`, `cloneable()`, `collapsed()`, `add_action_label()` and `default_items()`. On a repeater, `simple(field)`, `grid(2)` and `table(vec![TableColumn::make("Name")])` change the layout. Adding, moving and deleting items runs in the browser. Saving a repeater into a has-many relationship and customised item actions are not ported.

## Rich and Markdown editors

`RichEditor` and `MarkdownEditor` share the toolbar and attachment options: `toolbar_buttons(vec!["bold", "link"])`, `disable_toolbar_buttons()`, `file_attachments_disk()`, `file_attachments_directory()`, `file_attachments_max_size()`, `text_colors()`, `link_protocols(["https"])`, `min_height(240)`, `max_height(600)` (pixels, `u32`), `merge_tags()`. HTML is sanitised when saved and disallowed links are dropped. Custom blocks, mentions and editor plugins are not ported.

The [PHP fields page](../forms/fields) describes each field's behaviour in more depth; check a method's Rust signature on [docs.rs](https://docs.rs/alfakit) before you copy it from there.
