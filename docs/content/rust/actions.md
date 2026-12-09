---
title: Actions in AlfaKit for Laravel Rust
description: Buttons that open URLs, confirm, show modal forms and run handlers on the server, the prebuilt record actions, and toast and database notifications.
php: actions/overview
---

# Actions in AlfaKit for Laravel Rust

An action is a button on a page, a table row, a table toolbar or a layout component. It opens a URL, or opens a modal (a confirmation, content, a form) and runs a handler on the server through the panel's action endpoint.

```rust
use alfakit::prelude::*;

Action::make("publish")
    .label("Publish")
    .icon("send")
    .color("success")
    .requires_confirmation()
    .modal_description("The post goes live.")
    .action(|call| {
        Box::pin(async move {
            let record = call.record.clone().ok_or_else(|| laravel::abort(404))?;
            let mut values = serde_json::Map::new();
            values.insert("status".into(), serde_json::json!("published"));
            call.source.update(record.key, values).await?;

            Ok(ActionOutcome::notify("Published"))
        })
    })
```

Where actions go:

- a resource page: `Resource::header_actions(page, scope)` returns `Vec<ActionItem>` (`Action::make(...).into()`);
- a table: `record_actions()`, `header_actions()`, `bulk_actions()`, `empty_state_actions()` (see [Tables](tables#record-and-bulk-actions));
- layout: `Section::header_actions()`, `footer_actions()`, the `SchemaActions` component, and an infolist entry's `prefix_action()`, `suffix_action()`, `hint_action()` (the same methods on form fields come with the full field set, still being merged).

## Handlers

`action()` takes a closure that receives an `ActionCall` and returns a boxed future of `Result<ActionOutcome, Interrupt>`. `?` works on Laravel Rust errors. The call carries:

| Field            | What it is                            |
| ---------------- | ------------------------------------- |
| `call.scope`     | The user, operation and form state    |
| `call.record`    | The row's or page's record            |
| `call.records`   | The selected records of a bulk action |
| `call.data`      | The modal form's validated data       |
| `call.source`    | The owner's data source               |
| `call.arguments` | The action's arguments                |

And can respond with `call.notify(notification)`, `call.redirect(url)`, `call.download(name, content_type, bytes)` (the browser downloads it from a one-time link), or stop with `Err(call.halt())` (modal stays open) or `Err(call.cancel())`. `ActionOutcome::default()` does nothing more; `ActionOutcome::notify(title)` shows a success toast; `.redirect(url)` moves on.

Hooks run around the handler: `before()`, `before_form_validated()`, `after_form_validated()`, `after()`, and `mount_using()` when the modal opens.

## Modals and forms

```rust
Action::make("notify")
    .label("Send a notification")
    .icon("bell")
    .form(schema![TextInput::make("title").required().max_length(80), Textarea::make("message")])
    .fill_form(serde_json::json!({ "title": "Hello" }))
    .modal_submit_action_label("Send")
    .action(|call| {
        Box::pin(async move {
            let title = call.data["title"].as_str().unwrap_or_default().to_owned();
            call.notify(Notification::make().title(format!("Sent: {title}")).success());

            Ok(ActionOutcome::default())
        })
    })
```

- Confirmation: `requires_confirmation()`, `modal_heading()`, `modal_description()`, `modal_icon()`.
- Shape: `modal_width("lg")`, `slide_over()`, `sticky_modal_header()`, `sticky_modal_footer()`, `close_modal_by_clicking_away(false)`.
- Content: `modal_content(schema![...])`, `modal_content_html()`, `extra_modal_footer_actions()`; nested actions with `register_modal_actions()`.
- Forms: `form()`, or `form_using(|context| ...)` for a form built per record; `fill_form_using()`, `mutate_form_data_using()`, `disabled_form()`.

The data in `call.data` has passed the form's validation. Modal wizards (`steps()`) are not ported.

## Appearance, visibility and protection

`label()` and `tooltip()` take a value or a closure over the `ActionContext`. Style with `icon()`, `color()`, `button()`, `link()`, `icon_button()`, `outlined()`, `size("sm")`, `badge(3)`. `url()` / `record_url()` make it a link; `open_url_in_new_tab()`. `hidden()`, `visible()`, `visible_when(|record, scope| ...)` and `disabled()` decide whether it shows.

`authorize(condition)` or `authorize_ability(Ability::Update)` (the resource's `can`) refuse it; refused actions are hidden unless `authorization_tooltip()` or `authorization_notification()` show why. `requires_password_confirmation(Some(5))` asks for the user's password, remembered for 5 minutes, and `rate_limit(2, 60)` allows two runs a minute.

Group actions in a dropdown with `ActionGroup::make([...]).label("More")`, and bulk actions with `BulkActionGroup::make([...])`.

## Prebuilt actions

| Action                                                                       | Use                                                            |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `CreateAction::make()`                                                       | New record (the list page's default header action)             |
| `EditAction::make()`, `ViewAction::make()`                                   | Open the record's page                                         |
| `DeleteAction::make()`, `ForceDeleteAction::make()`, `RestoreAction::make()` | Row or page; restore and force-delete show for trashed records |
| `ReplicateAction::make()`, `ReplicateAction::excluding([...])`               | Copy a record                                                  |
| `DeleteBulkAction`, `ForceDeleteBulkAction`, `RestoreBulkAction`             | Bulk versions                                                  |
| `AttachAction`, `DetachAction`, `DetachBulkAction`                           | Belongs-to-many, in [relation managers](relation-managers)     |
| `AssociateAction`, `DissociateAction`, `DissociateBulkAction`                | Has-many                                                       |

Each checks the matching [ability](resources#authorization). Import and export actions are not ported.

## Notifications

`Notification` builds a toast: `title()`, `body()`, `success()`, `warning()`, `danger()`, `info()`, `icon()`, `duration()`, `persistent()` and `actions([NotificationAction::make("view").url("/admin/posts/1")])`. In a handler, `call.notify(...)` shows it on the page the browser lands on. `success_notification_title()` and `failure_notification_title()` set an action's own messages.

### Database notifications

The bell lists rows of Laravel's `notifications` table, so a PHP application sharing the database sees the same notifications. Create the table in a migration:

```rust
use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    alfakit::notifications::database::create_table(tx).await
}
```

Turn the bell on with `Panel::database_notifications()` (polled every 30 seconds; `database_notifications_polling("2m")` for another interval), then send from anywhere:

```rust
Notification::make()
    .title("Invoice paid")
    .body("Invoice 42 was paid.")
    .success()
    .actions([NotificationAction::make("view").label("Open").url("/admin/invoices/42").mark_as_read()])
    .send_to_database(user.id)
    .await?;
```

`send_to_database()` takes the user's key; rows are stored under `HasPanelUser::notifiable_type()`. Broadcasting new notifications in real time is not ported: the bell polls.

The [PHP actions overview](../actions/overview) and [modals page](../actions/modals) describe each option in more depth.
