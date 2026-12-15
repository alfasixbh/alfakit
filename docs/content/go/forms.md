---
title: Forms in AlfaKit for Laravel Go
description: Every form field ported to AlfaKit for Laravel Go, with shared field options, validation with Laravel Go rules, reactivity, repeaters and uploads.
php: forms/fields
---

# Forms in AlfaKit for Laravel Go

A resource's `Form(s)` returns `alfakit.NewForm(components...)`, a list of fields and [layout components](infolists-and-layout). Each field is built with `alfakit.New<Field>(name)`, where `name` is the attribute it reads and writes. This page lists what is ported; the PHP [Fields](../forms/fields) page explains each option in more depth, and the [API reference](https://pkg.go.dev/github.com/alfasixbh/alfakit-go) gives every Go signature. Option names match PHP, but arguments can differ, so check a signature there before you guess it from PHP.

```go
func (Showcase) Form(s *alfakit.Scope) *alfakit.Form {
	return alfakit.NewForm(
		alfakit.NewSection("Text",
			alfakit.NewTextInput("title").Required().MaxLength(120),
			alfakit.NewTextInput("email").Email().SuffixIcon("heroicon-o-envelope"),
			alfakit.NewTextInput("quantity").Numeric().MinValue(0).MaxValue(1000),
			alfakit.NewTextarea("summary").Rows(3).Autosize().ColumnSpanFull(),
		).Columns(2),
	)
}
```

## Field types

26 field types are ported, every PHP field except `MorphToSelect`.

| Field            | Constructor                          | Notable options                                                                                                                                                                                                             |
| ---------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TextInput        | `NewTextInput("title")`              | `Email`, `Password`, `Revealable`, `URL`, `Tel`, `Numeric`, `Integer`, `MinLength`, `MaxLength`, `MinValue`, `MaxValue`, `Step`, `Mask`, `Datalist`, `Copyable`, `Prefix`, `SuffixIcon`, `Trim`, `Translatable`             |
| Textarea         | `NewTextarea("body")`                | `Rows`, `Cols`, `Autosize`, `MaxLength`, `Trim`, `Translatable`                                                                                                                                                             |
| Select           | `NewSelect("status")`                | `Options`, `OptionsUsing`, `OptionGroups`, `Relationship`, `Searchable`, `Preload`, `Multiple`, `Native()`, `Boolean`, `SelectablePlaceholder(false)`, `Languages(codes...)`, `Currencies(codes...)`, `Timezones(zones...)` |
| Checkbox         | `NewCheckbox("accepted")`            | `Inline`, `Accepted`, `Declined`                                                                                                                                                                                            |
| Toggle           | `NewToggle("is_active")`             | `OnIcon`, `OffIcon`, `OnColor`, `OffColor`, `Accepted`, `Declined`                                                                                                                                                          |
| Radio            | `NewRadio("kind")`                   | `Options`, `Inline`, `Boolean`, `Descriptions`                                                                                                                                                                              |
| CheckboxList     | `NewCheckboxList("tags")`            | `Options`, `Columns`, `Searchable`, `BulkToggleable`                                                                                                                                                                        |
| ToggleButtons    | `NewToggleButtons("priority")`       | `Options`, `Colors`, `Icons`, `Multiple`, `Inline`, `Grouped`                                                                                                                                                               |
| DatePicker       | `NewDatePicker("published_on")`      | `Format`, `DisplayFormat`, `MinDate`, `MaxDate`, `Native`, `Timezone` (with a time, default: the panel's), `WeekStartsOnMonday`                                                                                             |
| DateTimePicker   | `NewDateTimePicker("published_at")`  | As DatePicker, plus `Seconds`, `MinutesStep`                                                                                                                                                                                |
| TimePicker       | `NewTimePicker("starts_at")`         | `Seconds`, `HoursStep`, `MinutesStep`                                                                                                                                                                                       |
| ColorPicker      | `NewColorPicker("color")`            | `Hex`, `RGB`, `RGBA`, `HSL`                                                                                                                                                                                                 |
| OneTimeCodeInput | `NewOneTimeCodeInput("code")`        | `Length`, `SubmitOnCompletion`                                                                                                                                                                                              |
| CodeEditor       | `NewCodeEditor("snippet")`           | `Language`, `LineNumbers`, `Wrap`, `TabSize`                                                                                                                                                                                |
| MoneyInput       | `NewMoneyInput("amount")`            | `Currency` (default: the panel's), `MinorUnits()`, `MinValue`, `MaxValue`; see [Money](#money)                                                                                                                              |
| Slider           | `NewSlider("rating")`                | `Range`, `Step`, `Tooltips`, `Pips`, `Multiple`, `Vertical`                                                                                                                                                                 |
| TagsInput        | `NewTagsInput("keywords")`           | `Suggestions`, `SplitKeys`, `Separator`, `Reorderable`                                                                                                                                                                      |
| KeyValue         | `NewKeyValue("meta")`                | `KeyLabel`, `ValueLabel`, `Addable`, `Deletable`, `Reorderable`                                                                                                                                                             |
| IconPicker       | `NewIconPicker("icon")`              | `Sets`, `AllowedIcons`, `ExcludeIcons`, `GridColumns`                                                                                                                                                                       |
| Hidden           | `NewHidden("token")`                 | `Default`                                                                                                                                                                                                                   |
| FileUpload       | `NewFileUpload("cover")`             | `Disk("public")` for files the browser shows, `Directory`, `Image`, `Avatar`, `Multiple`, `MaxFiles`, `MaxSize`, `AcceptedFileTypes`, `ImageEditor`                                                                         |
| RichEditor       | `NewRichEditor("body_html")`         | `ToolbarButtons`, `FileAttachmentsDisk`, `LinkProtocols` (default http, https, mailto, tel; other links lose their `href`), `MergeTags`, `Translatable`                                                                     |
| MarkdownEditor   | `NewMarkdownEditor("body_markdown")` | `ToolbarButtons`, `Translatable`                                                                                                                                                                                            |
| Repeater         | `NewRepeater("items")`               | `Schema`, `Simple`, `Table`, `ItemLabel`, `DefaultItems(n)`, `MinItems`, `MaxItems`, `Collapsible`, `Cloneable`                                                                                                             |
| Builder          | `NewBuilder("blocks")`               | `Blocks(NewBlock(...)...)`, `BlockNumbers`, `Searchable`                                                                                                                                                                    |
| ModalTableSelect | `NewModalTableSelect("author_id")`   | `Relationship`, `Multiple`, `ModalHeading`                                                                                                                                                                                  |

`NewDateTimePicker` and `NewTimePicker` return a `*DatePicker` set up for date and time, or time only. Options take `alfakit.Option{Value: "draft", Label: "Draft"}` values.

Some options differ from PHP:

- `Languages(codes...)`, `Currencies(codes...)` and `Timezones(zones...)` offer the codes you pass (`NewSelect("currency").Currencies("BHD", "EUR", "USD").Searchable()`), or the full list without arguments, as PHP: every tender currency, every language ICU names (names in English) and every IANA time zone the system's zone database has (so `Timezones()` needs tzdata on the server).
- Once a value is picked, a select offers an empty "—" option that clears it, even when it is `Required()` (saving it empty then fails validation). `SelectablePlaceholder(false)` removes it.
- Options that switch something on take no argument (`Native()`, `Multiple()`, `MinorUnits()`), and the few that can switch it off take a `bool` (`Grow(false)`, `SelectablePlaceholder(false)`). Every signature is in the [API reference](https://pkg.go.dev/github.com/alfasixbh/alfakit-go).

## Common field options

Every field has these, returning the field so they chain:

- **Labels and help:** `Label`, `HiddenLabel`, `Placeholder`, `HelperText`, `Hint`, `HintIcon`, `HintColor`, `InlineLabel`.
- **State:** `Default(value)`, `FormatStateUsing`, `DehydrateStateUsing`, `Dehydrated(false)`, `DehydratedWhen`, `StatePathAs(path)`.
- **Visibility and access:** `Hidden`, `HiddenWhen`, `HiddenOn(alfakit.OperationEdit)`, `VisibleWhen`, `VisibleOn`, `Disabled`, `DisabledWhen`, `DisabledOn`, `ReadOnly`, `ReadOnlyWhen`, `Autofocus`.
- **Validation:** `Required`, `RequiredWhen`, `Rule(rules...)`, `Unique(table, column...)` (see [Validation](#validation)).
- **Layout:** `ColumnSpan`, `ColumnSpanFull`, `ColumnStart`, `ColumnOrder`, `Grow(bool)`.
- **Attributes:** `ExtraAttributes`, `ExtraInputAttributes`, `ExtraFieldWrapperAttributes`, `Meta`.
- **Content slots and actions:** `AboveLabel`, `BelowLabel`, `AboveContent`, `BelowContent`, `PrefixAction`, `SuffixAction`, `HintAction`.

## Validation

Validation runs on the server with Laravel Go's validator, and the messages are Laravel's own, in the request's language (see [Validation messages](authentication#validation-messages)). Options such as `Required`, `MaxLength`, `Email` or `MinValue` add their rules. For anything else, add a rule with `Rule`. An `alfakit.Rule` pairs a Laravel Go rule (`Check`) with the name PHP's rules list uses (`Name`):

```go
import "go.laravel.com/validation/rule"

alfakit.NewTextInput("code").
	Required().
	Rule(alfakit.NewRule("alpha_dash", rule.AlphaDash), alfakit.NewRule("max:20", rule.Max(20)))
```

`alfakit.Rule{Name: "alpha", Check: rule.Alpha}` is the same as `alfakit.NewRule("alpha", rule.Alpha)`. Conditional rules use the `…When` variants: `RequiredWhen(func(s *alfakit.Scope) bool { … })`. See [Validation](../forms/validation) for the concepts.

### Unique values

`Unique(table, column...)` refuses a value the table's column already holds, with "The email has already been taken." under the field. `column` defaults to the field's name:

```go
alfakit.NewTextInput("email").Email().Required().Unique("customers") // customers.email
alfakit.NewTextInput("code").Unique("products", "sku")
```

On an edit form the record being edited is ignored, so it saves with its own value, as PHP's `unique(ignoreRecord: true)`. The record is matched by the key of the resource's (or relation manager's) `TableSource` when it reads the same table, else by `id`; a create form ignores nothing. `make:alfakit-resource --generate` adds `Unique` to integer, email and text columns with a single-column unique index. Back the column with a unique index too: two requests can pass the check at once, and the index then refuses the second save (a danger notification, see below).

For other conditions, write the rule yourself with Laravel Go's `rule.Unique(table, column)` and ignore the record from the scope, which is set on the edit page:

```go
func (Customers) Form(s *alfakit.Scope) *alfakit.Form {
	unique := rule.Unique("customers", "email")
	if s.Record != nil { // editing: the record may keep its own email
		unique = unique.Ignore(s.Record.Key)
	}

	return alfakit.NewForm(
		alfakit.NewTextInput("email").Email().Required().
			Rule(alfakit.NewRule("unique:customers,email", unique)),
	)
}
```

`rule.Unique(...).IgnoreCase()` and `.Where(column, value)` narrow the check.

A value the database refuses for a constraint (`NOT NULL`, unique, foreign key or check) on a create or edit page, in a modal or in an action shows a danger notification, "The record could not be processed.", instead of a server error: a modal form stays open and a page keeps the input. Nothing is saved for the refused write, but rows a handler wrote before it (in a bulk action) are kept, since there is no transaction. Validate in the form (`Unique`, `Required`) to get a message on the field instead.

## Reactivity

`Live()` sends the form state to the server when the field changes, `LiveOnBlur()` when it loses focus, and `LiveDebounce(ms)` after a pause; the server rebuilds the form for the new state. Conditions read the state with `s.Get`:

```go
published := func(s *alfakit.Scope) bool { return s.Get("status") == "published" }

alfakit.NewForm(
	alfakit.NewTextInput("title").Required().LiveOnBlur().
		AfterStateUpdated(func(u *alfakit.StateUpdate) { u.Set("slug", alfakit.Slug(u.Text())) }),
	alfakit.NewTextInput("slug"),
	alfakit.NewSelect("status").Options(
		alfakit.Option{Value: "draft", Label: "Draft"},
		alfakit.Option{Value: "published", Label: "Published"},
	).Live(),
	alfakit.NewDateTimePicker("published_at").VisibleWhen(published).RequiredWhen(published),
)
```

`AfterStateUpdated` receives an `*alfakit.StateUpdate` with `State()`, `Text()`, `Get(path)` and `Set(path, value)`, like PHP's `$state`, `$get` and `$set`. See [Reactivity](../forms/reactivity).

## Repeaters and builders

```go
alfakit.NewRepeater("items").
	Schema(alfakit.NewTextInput("name").Required(), alfakit.NewTextInput("qty").Integer()).
	DefaultItems(0).
	ItemLabel(func(state map[string]any, _ int) string { name, _ := state["name"].(string); return name })

alfakit.NewBuilder("blocks").Blocks(
	alfakit.NewBlock("heading").Icon("heroicon-o-h1").Schema(alfakit.NewTextInput("text").Required()),
	alfakit.NewBlock("paragraph").Schema(alfakit.NewTextarea("body")),
)
```

A table source stores list and map state (repeaters, builders, tags, key-value pairs, translations) as JSON text, as Laravel's `array` casts do. The fields, `NewKeyValueEntry` and `NewRepeatableEntry` read it back without help; table columns, `call.Record` and your own code get the raw text unless the source decodes it, so declare JSON columns on the source with `Cast` (see [Casts](resources#casts)). An empty key-value is stored as `{}`:

```go
var orders = alfakit.NewTableSource("orders").Cast("items", alfakit.CastJSON).Cast("meta", alfakit.CastJSON)
```

## Money

`NewMoneyInput("amount")` saves a decimal string with the currency's decimal places (`"12.50"` for USD, `"12.500"` for BHD), so store it in a decimal column (`table.Decimal("amount", 10, 2)` in a migration). With `MinorUnits()` it saves an integer of the smallest unit (`1250` cents) for an integer column. Show the amount with the same choice:

```go
alfakit.NewMoneyInput("total").Currency("USD")               // "12.50" in a decimal column
alfakit.NewTextColumn("total").Money("USD")                  // reads 12.50
alfakit.NewMoneyInput("price").MinorUnits()                  // 1250 in an integer column, the panel's currency
alfakit.NewTextColumn("price").Money().InMinorUnits()        // reads 1250 as 12.50
```

`Money()` on a column or entry without a currency uses the panel's (`Currency("EUR")` on the panel). `DivideBy(100)` divides other stored values first. Table summaries under a money column are not formatted.

## File uploads

```go
alfakit.NewFileUpload("cover").Image().Disk("public").Directory("covers")

alfakit.NewFileUpload("attachments").Multiple().Disk("public").Directory("attachments").
	MaxFiles(3).AcceptedFileTypes("application/pdf", "text/plain")
```

Files go to the panel's upload endpoint first and are kept as temporary uploads on the default disk, checked against the field's size and type limits. Saving the form moves them to the Laravel Go disk and directory you name.

Name the `public` disk for files the browser shows (images, avatars, downloads): Laravel Go serves it at `/storage`, so `covers/1.png` on it is `/storage/covers/1.png`, which is where `NewImageColumn` and `NewImageEntry` look (the column's `DiskURL` and the entry's `BaseURL` change that). Without `Disk`, files go to the default `local` disk (`storage/app/private`), which is not served, and their previews and image columns show broken images. `make:alfakit-resource --generate` writes image uploads as `.Image().Disk("public")`. File types that run in a browser or on a server, such as HTML and scripts, are never stored. Chunked uploads are not ported.

## Not ported

- `MorphToSelect`.
- Select's create and edit option forms, and many-to-many relationships for `Select` and `CheckboxList`.
- RichEditor custom blocks, mentions and editor plugins.
- ModalTableSelect's picker table (the field itself works).
- Fields inside a layout component's `Relationship(...)` are shown and validated but not saved.

Relationship selects load every option, on the page and again when validating. See [Known divergences](parity#known-divergences).
