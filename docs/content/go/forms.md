---
title: Forms in AlfaKit for Laravel Go
description: Every form field ported to AlfaKit for Laravel Go, with shared field options, validation with Laravel Go rules, reactivity, repeaters and uploads.
php: forms/fields
---

# Forms in AlfaKit for Laravel Go

A resource's `Form(s)` returns `alfakit.NewForm(components...)`, a list of fields and [layout components](infolists-and-layout). Each field is built with `alfakit.New<Field>(name)`, where `name` is the attribute it reads and writes. This page lists what is ported; the PHP [Fields](../forms/fields) page explains each option in more depth.

> The full set of fields below is on the module's `port/forms` branch and has not been merged into `main` yet. `main` has `TextInput`, `Textarea`, `Select` and `Toggle` with a smaller set of shared options. See [Feature parity](parity).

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

| Field            | Constructor                          | Notable options                                                                                                                                                                                                 |
| ---------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TextInput        | `NewTextInput("title")`              | `Email`, `Password`, `Revealable`, `URL`, `Tel`, `Numeric`, `Integer`, `MinLength`, `MaxLength`, `MinValue`, `MaxValue`, `Step`, `Mask`, `Datalist`, `Copyable`, `Prefix`, `SuffixIcon`, `Trim`, `Translatable` |
| Textarea         | `NewTextarea("body")`                | `Rows`, `Cols`, `Autosize`, `MaxLength`, `Trim`, `Translatable`                                                                                                                                                 |
| Select           | `NewSelect("status")`                | `Options`, `OptionsUsing`, `OptionGroups`, `Relationship`, `Searchable`, `Preload`, `Multiple`, `Native`, `Boolean`, `Languages`, `Currencies`, `Timezones`                                                     |
| Checkbox         | `NewCheckbox("accepted")`            | `Inline`, `Accepted`, `Declined`                                                                                                                                                                                |
| Toggle           | `NewToggle("is_active")`             | `OnIcon`, `OffIcon`, `OnColor`, `OffColor`, `Accepted`, `Declined`                                                                                                                                              |
| Radio            | `NewRadio("kind")`                   | `Options`, `Inline`, `Boolean`, `Descriptions`                                                                                                                                                                  |
| CheckboxList     | `NewCheckboxList("tags")`            | `Options`, `Columns`, `Searchable`, `BulkToggleable`                                                                                                                                                            |
| ToggleButtons    | `NewToggleButtons("priority")`       | `Options`, `Colors`, `Icons`, `Multiple`, `Inline`, `Grouped`                                                                                                                                                   |
| DatePicker       | `NewDatePicker("published_on")`      | `Format`, `DisplayFormat`, `MinDate`, `MaxDate`, `Native`, `Timezone`, `WeekStartsOnMonday`                                                                                                                     |
| DateTimePicker   | `NewDateTimePicker("published_at")`  | As DatePicker, plus `Seconds`, `MinutesStep`                                                                                                                                                                    |
| TimePicker       | `NewTimePicker("starts_at")`         | `Seconds`, `HoursStep`, `MinutesStep`                                                                                                                                                                           |
| ColorPicker      | `NewColorPicker("color")`            | `Hex`, `RGB`, `RGBA`, `HSL`                                                                                                                                                                                     |
| OneTimeCodeInput | `NewOneTimeCodeInput("code")`        | `Length`, `SubmitOnCompletion`                                                                                                                                                                                  |
| CodeEditor       | `NewCodeEditor("snippet")`           | `Language`, `LineNumbers`, `Wrap`, `TabSize`                                                                                                                                                                    |
| MoneyInput       | `NewMoneyInput("amount")`            | `Currency`, `MinorUnits`, `MinValue`, `MaxValue`                                                                                                                                                                |
| Slider           | `NewSlider("rating")`                | `Range`, `Step`, `Tooltips`, `Pips`, `Multiple`, `Vertical`                                                                                                                                                     |
| TagsInput        | `NewTagsInput("keywords")`           | `Suggestions`, `SplitKeys`, `Separator`, `Reorderable`                                                                                                                                                          |
| KeyValue         | `NewKeyValue("meta")`                | `KeyLabel`, `ValueLabel`, `Addable`, `Deletable`, `Reorderable`                                                                                                                                                 |
| IconPicker       | `NewIconPicker("icon")`              | `Sets`, `AllowedIcons`, `ExcludeIcons`, `GridColumns`                                                                                                                                                           |
| Hidden           | `NewHidden("token")`                 | `Default`                                                                                                                                                                                                       |
| FileUpload       | `NewFileUpload("cover")`             | `Disk`, `Directory`, `Image`, `Avatar`, `Multiple`, `MaxFiles`, `MaxSize`, `AcceptedFileTypes`, `ImageEditor`                                                                                                   |
| RichEditor       | `NewRichEditor("body_html")`         | `ToolbarButtons`, `FileAttachmentsDisk`, `MergeTags`, `Translatable`                                                                                                                                            |
| MarkdownEditor   | `NewMarkdownEditor("body_markdown")` | `ToolbarButtons`, `Translatable`                                                                                                                                                                                |
| Repeater         | `NewRepeater("items")`               | `Schema`, `Simple`, `Table`, `ItemLabel`, `MinItems`, `MaxItems`, `Collapsible`, `Cloneable`                                                                                                                    |
| Builder          | `NewBuilder("blocks")`               | `Blocks(NewBlock(...)...)`, `BlockNumbers`, `Searchable`                                                                                                                                                        |
| ModalTableSelect | `NewModalTableSelect("author_id")`   | `Relationship`, `Multiple`, `ModalHeading`                                                                                                                                                                      |

`NewDateTimePicker` and `NewTimePicker` return a `*DatePicker` set up for date and time, or time only. Options take `alfakit.Option{Value: "draft", Label: "Draft"}` values.

## Common field options

Every field has these, returning the field so they chain:

- **Labels and help:** `Label`, `HiddenLabel`, `Placeholder`, `HelperText`, `Hint`, `HintIcon`, `HintColor`, `InlineLabel`.
- **State:** `Default(value)`, `FormatStateUsing`, `DehydrateStateUsing`, `Dehydrated(false)`, `DehydratedWhen`, `StatePathAs(path)`.
- **Visibility and access:** `Hidden`, `HiddenWhen`, `HiddenOn(alfakit.OperationEdit)`, `VisibleWhen`, `VisibleOn`, `Disabled`, `DisabledWhen`, `DisabledOn`, `ReadOnly`, `ReadOnlyWhen`, `Autofocus`.
- **Layout:** `ColumnSpan`, `ColumnSpanFull`, `ColumnStart`, `ColumnOrder`, `Grow`.
- **Attributes:** `ExtraAttributes`, `ExtraInputAttributes`, `ExtraFieldWrapperAttributes`, `Meta`.
- **Content slots and actions:** `AboveLabel`, `BelowLabel`, `AboveContent`, `BelowContent`, `PrefixAction`, `SuffixAction`, `HintAction`.

## Validation

Validation runs on the server with Laravel Go's validator, and the messages are Laravel's own. Options such as `Required`, `MaxLength`, `Email` or `MinValue` add their rules. For anything else, add a rule with `Rule`. An `alfakit.Rule` pairs a Laravel Go rule (`Check`) with the name PHP's rules list uses (`Name`):

```go
import "go.laravel.com/validation/rule"

alfakit.NewTextInput("code").
	Required().
	Rule(alfakit.NewRule("alpha_dash", rule.AlphaDash), alfakit.NewRule("max:20", rule.Max(20)))
```

`alfakit.Rule{Name: "alpha", Check: rule.Alpha}` is the same as `alfakit.NewRule("alpha", rule.Alpha)`. Conditional rules use the `…When` variants: `RequiredWhen(func(s *alfakit.Scope) bool { … })`. See [Validation](../forms/validation) for the concepts.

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

A table source stores list and map state (repeaters, builders, tags, key-value pairs, translations) as JSON text, as Laravel's `array` casts do.

## File uploads

```go
alfakit.NewFileUpload("cover").Image().Disk("public").Directory("covers")

alfakit.NewFileUpload("attachments").Multiple().Disk("public").Directory("attachments").
	MaxFiles(3).AcceptedFileTypes("application/pdf", "text/plain")
```

Files go to the panel's upload endpoint first and are kept as temporary uploads on the default disk, checked against the field's size and type limits. Saving the form moves them to the Laravel Go disk and directory you name. File types that run in a browser or on a server, such as HTML and scripts, are never stored. Chunked uploads are not ported.

## Not ported

- `MorphToSelect`.
- Select's create and edit option forms, and many-to-many relationships for `Select` and `CheckboxList`.
- RichEditor custom blocks, mentions and editor plugins.
- ModalTableSelect's picker table (the field itself works).
- Fields inside a layout component's `Relationship(...)` are shown and validated but not saved.

Relationship selects load every option, on the page and again when validating. See [Known divergences](parity#known-divergences).
