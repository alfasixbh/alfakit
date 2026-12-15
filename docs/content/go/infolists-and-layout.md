---
title: Infolists and layout in AlfaKit for Laravel Go
description: Layout components, infolist entries, the resource view page and value formatting in AlfaKit for Laravel Go.
php: infolists/overview
---

# Infolists and layout in AlfaKit for Laravel Go

Layout components arrange fields in forms and entries in infolists. An infolist shows a record read-only on the resource's view page. Both work as in PHP; see [Infolists](../infolists/overview) and [Form layout](../forms/layout) for the concepts, and the [API reference](https://pkg.go.dev/github.com/alfasixbh/alfakit-go#Infolist) for every Go signature.

## Layout components

| Component                              | Constructor                                                                            |
| -------------------------------------- | -------------------------------------------------------------------------------------- |
| Section                                | `NewSection("Content", components...)`                                                 |
| Grid                                   | `NewGrid(2, components...)` or `NewGrid(alfakit.Columns{"default": 1, "lg": 3}, ...)`  |
| Group                                  | `NewGroup(components...)`                                                              |
| Fieldset                               | `NewFieldset("Visibility", components...)`                                             |
| FusedGroup                             | `NewFusedGroup(components...)`                                                         |
| Tabs                                   | `NewTabs("Draft", alfakit.NewTab("Content", components...), ...)`                      |
| Wizard                                 | `NewWizard(alfakit.NewStep("Content", components...), ...)`                            |
| Flex, Split                            | `NewFlex(components...)`, `NewSplit(components...)`                                    |
| Callout                                | `NewCallout("Heading").Description("…").Info()`                                        |
| Text, Html, Icon, Image                | `NewText("…")`, `NewHtml(content)`, `NewIcon("star")`, `NewImage(url, alt)`            |
| EmptyState, UnorderedList, Placeholder | `NewEmptyState("Nothing yet")`, `NewUnorderedList(items...)`, `NewPlaceholder("name")` |
| View                                   | `NewView("MyComponent")` (a component registered in the renderer)                      |
| SchemaActions                          | `NewSchemaActions(actions...)`                                                         |
| Embedded                               | `NewEmbeddedSchema(name)`, `NewEmbeddedTable()`, `NewEmbeddedRelationManagers()`       |

Every layout component has `Columns`, `ColumnSpan`, `ColumnSpanFull`, `Hidden`, `HiddenWhen`, `VisibleWhen`, `HiddenOn`, `VisibleOn`, `Disabled`, `ExtraAttributes` and `Key`. Sections add `Description`, `Icon`, `Collapsible`, `Collapsed`, `Aside`, `Compact`, `HeaderActions` and `FooterActions`.

A create wizard and edit tabs, from the playground:

```go
func (Drafts) Form(s *alfakit.Scope) *alfakit.Form {
	if s.Operation == alfakit.OperationCreate {
		return alfakit.NewForm(
			alfakit.NewWizard(
				alfakit.NewStep("Content", draftContent()...).Description("Title and text").Icon("heroicon-o-pencil-square"),
				alfakit.NewStep("Publishing", draftPublishing()...).Description("Status"),
			),
		)
	}
	return alfakit.NewForm(
		alfakit.NewCallout("Drafts share the posts table").Description("Changes here show up under Posts too.").Info(),
		alfakit.NewTabs("Draft",
			alfakit.NewTab("Content", alfakit.NewSection("Text", draftContent()...)),
			alfakit.NewTab("Publishing", alfakit.NewFieldset("Visibility", draftPublishing()...)).Badge("2"),
		),
	)
}

// HasWizardForm: the create form is a wizard, so Create and Cancel wait for its last step.
func (Drafts) HasWizardForm(s *alfakit.Scope) bool { return s.Operation == alfakit.OperationCreate }
```

Each wizard step is validated on the server before the next one opens. A resource that implements `WizardFormed` (`HasWizardForm(s *Scope) bool`, PHP's `HasWizard`) and returns `true` sends its create (or edit) form as a wizard: the page's Create and Cancel buttons (Save on the edit page) show only on the wizard's last step, so the record can't be saved before every step was seen. Without it, a `NewWizard` in a form keeps the page's buttons on every step, as a plain `Wizard` in PHP.

## The view page

A resource that implements `Infolist(s *alfakit.Scope) *alfakit.Infolist` gets a view page at `/{panel}/{slug}/{record}` with an Edit button in its header, and the list's rows get a View action:

```go
func (Posts) Infolist(s *alfakit.Scope) *alfakit.Infolist {
	return alfakit.NewInfolist(
		alfakit.NewSection("Post",
			alfakit.NewTextEntry("title").Weight("bold"),
			alfakit.NewTextEntry("author.name").Label("Author").Placeholder("No author"),
			alfakit.NewTextEntry("status").Badge().ColorUsing(statusColor),
			alfakit.NewIconEntry("is_featured").Label("Featured").Boolean(),
			alfakit.NewTextEntry("created_at").Label("Created").DateTime(),
			alfakit.NewTextEntry("updated_at").Label("Updated").Since(),
		).Icon("heroicon-o-document-text").Description("What readers see").Columns(3),
		alfakit.NewSection("Body",
			alfakit.NewTextEntry("body").HiddenLabel().Placeholder("Nothing written yet").HTML().Prose().ColumnSpanFull(),
		).Collapsible(),
	)
}

func statusColor(item alfakit.EntryItem) string {
	switch item.Text() {
	case "published":
		return "success"
	case "review":
		return "warning"
	}
	return "gray"
}
```

## Entries

All 8 PHP entry types are ported:

| Entry           | Constructor                               | Notable options                                                                                                                                                                                                      |
| --------------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TextEntry       | `NewTextEntry("title")`                   | `Badge`, `Color`, `ColorUsing`, `Icon`, `Weight`, `Size`, `Date`, `DateTime`, `Since`, `Money`, `InMinorUnits`, `Numeric`, `Limit`, `Words`, `Bulleted`, `Copyable`, `HTML`, `Markdown`, `Prose`, `Prefix`, `Suffix` |
| IconEntry       | `NewIconEntry("is_featured")`             | `Boolean`, `TrueIcon`, `FalseIcon`, `Icon`, `Color`                                                                                                                                                                  |
| ImageEntry      | `NewImageEntry("avatar")`                 | `Circular`, `Square`, `ImageSize`, `Stacked`, `DefaultImageURL`                                                                                                                                                      |
| ColorEntry      | `NewColorEntry("color")`                  | `Copyable`, `Size`                                                                                                                                                                                                   |
| KeyValueEntry   | `NewKeyValueEntry("meta")`                | `KeyLabel`, `ValueLabel`                                                                                                                                                                                             |
| CodeEntry       | `NewCodeEntry("payload")`                 | `Grammar`, `Copyable`, `CompactJSON`                                                                                                                                                                                 |
| ViewEntry       | `NewViewEntry("chart")`                   | `Component`, `Props`                                                                                                                                                                                                 |
| RepeatableEntry | `NewRepeatableEntry("items", entries...)` | `Columns`, `Grid`, `Table`, `Contained`                                                                                                                                                                              |

Every entry has `Label`, `HiddenLabel`, `Placeholder`, `HelperText`, `Hint`, `Tooltip`, `URL`, `OpenURLInNewTab`, `Default`, `ColumnSpan`, `Hidden`, `VisibleWhen`, the content slots and `AlignStart` / `AlignCenter` / `AlignEnd`.

## Formatting

Dates, numbers and money follow the panel's language, `Currency` and `Timezone` (see [Panels](panels#languages-and-formatting)):

```go
alfakit.NewPanel[models.User]("admin").Locales("en", "de").Currency("EUR").Timezone("Europe/Berlin")
```

```go
alfakit.NewTextEntry("total").Money()        // the panel's currency
alfakit.NewTextEntry("total").Money("USD")   // a fixed currency
alfakit.NewTextEntry("ratio").Numeric(2)
alfakit.NewTextEntry("published_at").Date()
```

Number and money formats cover English, German, French, Dutch and Hindi (India); other languages fall back to English. Dates are formatted in English in every language. `Markdown()` renders GitHub-flavoured Markdown with raw HTML escaped, then sanitised.

## Rich text and JSON

A `RichEditor` saves HTML. A plain text entry shows that HTML as text, tags and all; `HTML()` renders it, sanitised (scripts, event attributes and `javascript:` links are removed), and `Prose()` adds typography:

```go
alfakit.NewTextEntry("body").HTML().Prose().ColumnSpanFull()
```

`SanitizeHTML(false)` skips the sanitising, for HTML you produce yourself. `Markdown()` is the same for Markdown text.

`NewKeyValueEntry` and `NewRepeatableEntry` read a map or a list, and decode JSON text (an object or a list) themselves, so they work without a cast; other text is shown as it is. Declare `Cast("meta", alfakit.CastJSON)` on the source when other code reads the value as a map or list (see [Casts](resources#casts)).

## Not ported

- Currency names, file sizes, `toMinorUnits` and `Html::toText`.
- `DeferLoading()` is accepted and ignored: children are always sent.
- Fields inside a component's `Relationship(...)` are shown and validated but not saved.
- Wizard step hooks, the view page's relation managers and sub-navigation, and infolist relationship aggregates (counts, sums).

See [Known divergences](parity#known-divergences).
