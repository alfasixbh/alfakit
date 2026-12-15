---
title: Actions in AlfaKit for Laravel Go
description: Buttons that run Go code in AlfaKit for Laravel Go, including modals, forms, confirmation, prebuilt actions, bulk actions and notifications.
php: actions/overview
---

# Actions in AlfaKit for Laravel Go

An action is a button that runs a Go handler on the server, opens a URL, or opens a modal first (a confirmation or a form). The renderer posts it to the panel's action endpoint with the page's context token; authorisation, validation and the handler all run in Go. The PHP [Actions](../actions/overview) page explains the concepts in more depth, and the [API reference](https://pkg.go.dev/github.com/alfasixbh/alfakit-go#Action) gives every Go signature.

## A first action

```go
alfakit.NewAction("archive").Label("Archive").Icon("archive").Color("warning").
	RequiresConfirmation().
	SuccessNotificationTitle("Archived").
	Action(func(call *alfakit.ActionCall) (alfakit.ActionResult, error) {
		return alfakit.ActionResult{}, call.Source.Update(call.Context(), call.Record.Key, map[string]any{"status": "draft"})
	})
```

The handler receives an `*alfakit.ActionCall`: `Scope`, `Record` (a row's or the page's record), `Records` (a bulk action's selection), `Data` (the modal form's validated data), `Source` (the owner's data source), `Arguments` and `Request`. Return `alfakit.Notify("Done")` to show a success toast, or an `ActionResult` with `Redirect`.

On `ActionCall`, `Notify(notification)` adds a toast, `Redirect(url)` sends the browser elsewhere, `Download(name, contentType, body)` sends a file (served once from a one-time link), and `Halt()` / `Cancel()` stop the action.

## Where actions go

- **Resource header:** implement `HeaderActions(page string, s *alfakit.Scope) []alfakit.ActionItem`; `page` is `list`, `create`, `edit` or `view`. Without it, the list has a "New …" button, the edit page View (when the resource has a view page) and Delete buttons, as PHP's generated edit page (Delete is hidden when `Can` refuses it or the record is trashed, and goes back to the list), and the view page an Edit button; nested resources' edit pages have none. Implementing it replaces those defaults on every page.
- **Table rows:** `Table.RecordActions(items...)`.
- **Table header and bulk:** `Table.HeaderActions(items...)`, `Table.BulkActions(items...)`.

`alfakit.NewActionGroup(actions...).Label("More")` puts actions in a dropdown.

```go
func (Posts) HeaderActions(page string, s *alfakit.Scope) []alfakit.ActionItem {
	switch page {
	case "edit", "view":
		return []alfakit.ActionItem{alfakit.NewDeleteAction()}
	case "list":
		return []alfakit.ActionItem{alfakit.NewCreateAction()}
	}
	return nil
}
```

## Modals and forms

`Form(components...)` gives the action a modal form; its validated data arrives in `call.Data`:

```go
alfakit.NewAction("notify").Label("Send a notification").Icon("bell").Button().
	Form(
		alfakit.NewTextInput("title").Required().MaxLength(80),
		alfakit.NewTextarea("message"),
	).
	FillForm(map[string]any{"title": "Hello"}).
	ModalDescription("It goes to your bell, and shows as a toast now.").
	ModalSubmitActionLabel("Send").
	Action(func(call *alfakit.ActionCall) (alfakit.ActionResult, error) {
		title, _ := call.Data["title"].(string)
		call.Notify(alfakit.NewNotification().Title("Sent: " + title).Success())
		return alfakit.ActionResult{}, nil
	})
```

On a row action the modal starts with the record's values; a field with `Default(value)` whose attribute the record does not have starts at its default (the record's own values, null ones included, win).

### Types in `call.Data`

`call.Data` holds the validated values, keyed by field name, with these Go types when the form is filled in the panel (the renderer sends typed numbers as text; a number your own client posts as a JSON number arrives as `float64` in a `TextInput`):

| Field                                                            | Go type in `call.Data`                                                         |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `TextInput`, `Textarea`, `ColorPicker`, single `Select`, `Radio` | `string`                                                                       |
| `TextInput().Integer()`                                          | `int64`                                                                        |
| `TextInput().Numeric()`                                          | `int64` for a whole number, else `float64`                                     |
| `Toggle`, `Checkbox`                                             | `bool`                                                                         |
| `Select().Multiple()`, `CheckboxList`, `TagsInput`               | `[]any` of `string`                                                            |
| `MoneyInput`                                                     | `string` with the currency's decimals (`"12.50"`); `int64` with `MinorUnits()` |
| `DatePicker`, `DateTimePicker`, `TimePicker`                     | `string` (`"2026-01-05"`, `"2026-01-05 10:30"`, `"09:15"`)                     |
| `Slider`                                                         | `int64`                                                                        |
| `KeyValue`                                                       | `map[string]any`; `alfakit.EmptyKeyValue{}` when empty (it encodes as `[]`)    |
| `Repeater`                                                       | `[]any` of `map[string]any`                                                    |

An empty field is `nil`. Assert the exact type: `call.Data["quantity"].(int)` is never true, and with the `v, _ :=` form it quietly gives `0`:

```go
quantity, _ := call.Data["quantity"].(int64) // TextInput("quantity").Integer()
title, _ := call.Data["title"].(string)
stock, _ := call.Record.Get("stock").(int64) // an integer column on SQLite
```

The record's own values are read with `call.Record.Get(name)` or `call.Record.Text(name)` (see [Records](resources#records)).

`RequiresConfirmation()`, `ModalHeading`, `ModalIcon`, `ModalWidth`, `SlideOver()`, `ModalCancelActionLabel` and `CloseModalByClickingAway` shape the modal; see [Modals](../actions/modals).

## Conditions, authorisation and limits

- `VisibleWhen`, `HiddenWhen`, `DisabledWhen`, `LabelUsing` and `URLUsing` take a function of an `*alfakit.ActionContext` (its `Scope` and `Record`).
- `AuthorizeAbility(alfakit.AbilityUpdate)` checks the resource's `Can`; `AuthorizeWhen` takes your own condition.
- `RequiresPasswordConfirmation(minutes)` asks for the user's password and remembers it for that long.
- `RateLimit(maxAttempts, decaySeconds)` limits how often a user may run the action.
- `URL(url)` and `OpenURLInNewTab()` turn the action into a link.

## Prebuilt actions

| Constructor                                                         | What it does                                                |
| ------------------------------------------------------------------- | ----------------------------------------------------------- |
| `NewCreateAction()`, `NewEditAction()`, `NewViewAction()`           | Open the resource's create, edit or view page               |
| `NewDeleteAction()`, `NewForceDeleteAction()`, `NewRestoreAction()` | Delete, force-delete or restore a record, with confirmation |
| `NewReplicateAction(excluded...)`                                   | Copy a record, leaving out the named attributes (see below) |
| `NewAssociateAction(multiple)`, `NewDissociateAction()`             | Has-many links in relation managers                         |
| `NewAttachAction(multiple, pivot...)`, `NewDetachAction()`          | Many-to-many links in relation managers                     |

`NewReplicateAction` copies every attribute except the key, the timestamps and the ones you name. A column you leave out that is `NOT NULL` or unique needs a value for the copy: give the action a form, whose data overrides the copy's attributes:

```go
alfakit.NewReplicateAction("number").Form(alfakit.NewTextInput("number").Required().Unique("invoices"))
```

See [Prebuilt actions](../actions/prebuilt) for what each does in PHP.

## Bulk actions

A bulk action is an `*alfakit.Action` made with `NewBulkAction`, whose handler reads `call.Records`:

```go
alfakit.NewBulkActionGroup(
	alfakit.NewBulkAction("publish").Label("Publish").Icon("send").RequiresConfirmation().
		Action(func(call *alfakit.ActionCall) (alfakit.ActionResult, error) {
			for _, record := range call.Records {
				if err := call.Source.Update(call.Context(), record.Key, map[string]any{"status": "published"}); err != nil {
					return alfakit.ActionResult{}, err
				}
			}
			return alfakit.Notify("Published"), nil
		}),
	alfakit.NewDeleteBulkAction(),
)
```

`NewDeleteBulkAction`, `NewForceDeleteBulkAction`, `NewRestoreBulkAction`, `NewDetachBulkAction` and `NewDissociateBulkAction` are prebuilt. Bulk actions go in `Table.BulkActions(...)`; rows then get checkboxes.

## Notifications

Toasts are `*alfakit.Notification` values: `NewNotification().Title("Saved").Body("…").Success()` (or `Warning`, `Danger`, `Info`), with `Duration`, `Persistent` and `Actions(alfakit.NewNotificationAction("view").URL(url))`. Send one with `call.Notify(...)`; it shows on the next page.

For the bell, turn database notifications on, create Laravel's `notifications` table, and send to a user:

```go
alfakit.NewPanel[models.User]("admin").DatabaseNotifications()

// a migration
func createNotificationsTable(ctx context.Context) error {
	return alfakit.CreateNotificationsTable(ctx)
}

// in a handler
err := alfakit.NewNotification().Title(title).Success().
	SendToDatabase(call.Context(), alfakit.UserNotifiable(call.Scope.User.Key))
```

`DatabaseNotificationsPolling("2m")` changes how often the bell refreshes (default 30 seconds). The playground's `/admin` panel turns the bell on this way.

## Not ported

Wizards in action modals, undo, `databaseTransaction`, modal lifecycle hooks, gate ability strings, broadcast notifications, and the Export, Import, History, Impersonate and LocaleSwitcher actions. Rate limiting uses Laravel Go's token bucket, so the "wait N seconds" message can differ from PHP. See [Known divergences](parity#known-divergences).
