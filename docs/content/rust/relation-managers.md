---
title: Relation managers in AlfaKit for Laravel Rust
description: Manage a record's has-many and belongs-to-many records in tables under its edit page, and nest a resource under another resource's records.
php: resources/relation-managers
---

# Relation managers in AlfaKit for Laravel Rust

A relation manager shows a record's related records in a table under its edit page, with their own create, edit, delete, attach and detach actions in modals. Every record it touches belongs to the parent record.

## Declare the relationship

Relation managers read the relationship from the resource's `TableSource`. Declare it there first:

```rust
fn source(&self) -> Arc<dyn DataSource> {
    Arc::new(
        TableSource::new("posts")
            .has_many("comments", TableSource::new("comments"), "post_id")
            .belongs_to_many("tags", TableSource::new("tags"), "post_tag", "post_id", "tag_id", "name", &["note"]),
    )
}
```

- `has_many(name, related, foreign_key)`: the related table's column that points at the parent.
- `belongs_to_many(name, related, pivot_table, foreign_pivot_key, related_pivot_key, title_column, pivot_columns)`: the pivot table, its two keys, the related column that names a record (for the attach select), and the pivot columns to read and write.

A manager for a relationship the source does not declare fails with a server error.

## Return the managers

```rust
use alfakit::relations;

fn relations(&self) -> Vec<RelationManager> {
    vec![
        RelationManager::make("comments")
            .model_labels("comment", "comments")
            .record_title_attribute("body")
            .form(|_| Form::new().schema(schema![Textarea::make("body").required().max_length(500)]))
            .table(|_| {
                Table::new()
                    .columns(columns![TextColumn::make("body").searchable(), TextColumn::make("created_at").date_time().sortable()])
                    .header_actions(vec![relations::create_action("comment")])
                    .record_actions(vec![relations::edit_action(), relations::delete_action()])
                    .paginated([5, 10])
            }),
        RelationManager::make("tags")
            .model_labels("tag", "tags")
            .record_title_attribute("name")
            .form(|_| Form::new().schema(schema![TextInput::make("name").required().max_length(40)]))
            .table(|_| {
                Table::new()
                    .columns(columns![TextColumn::make("name"), TextColumn::make("note")])
                    .header_actions(vec![
                        AttachAction::with_pivot_form(false, || schema![TextInput::make("note")]),
                        relations::create_action("tag"),
                    ])
                    .record_actions(vec![relations::detach_action()])
            }),
    ]
}
```

| Method                                | What it does                                                                |
| ------------------------------------- | --------------------------------------------------------------------------- |
| `RelationManager::make(relationship)` | A manager of a declared relationship                                        |
| `model_labels(singular, plural)`      | Labels for headings and buttons                                             |
| `title(title)`                        | The tab and table heading (default: the relationship name as a headline)    |
| `record_title_attribute(column)`      | Names a related record in headings (default: its key)                       |
| `form(\|scope\| Form)`                | The create and edit modals' form, built per request                         |
| `table(\|scope\| Table)`              | The table, built per request                                                |
| `lazy(false)`                         | Send the table with the page (lazy managers, the default, load right after) |

## Actions

The `relations` helpers return the prebuilt actions set up for a manager:

| Helper                                | Prebuilt action | Relationship                                     |
| ------------------------------------- | --------------- | ------------------------------------------------ |
| `relations::create_action("comment")` | `CreateAction`  | creates a related record linked to the parent    |
| `relations::edit_action()`            | `EditAction`    | edits in a modal                                 |
| `relations::delete_action()`          | `DeleteAction`  | deletes after a confirmation                     |
| `relations::attach_action()`          | `AttachAction`  | belongs-to-many: picks a record not attached yet |
| `relations::detach_action()`          | `DetachAction`  | belongs-to-many: unlinks, the record stays       |

You can also use the prebuilt actions directly: `AttachAction::multiple()`, `AttachAction::with_pivot_form(false, || schema![TextInput::make("note")])` (the select followed by pivot fields), `DetachBulkAction::make()`, and for has-many `AssociateAction::make()`, `DissociateAction::make()` and `DissociateBulkAction::make()`. Dissociating sets the foreign key to `NULL`, so the column must be nullable. Saving a manager needs the parent resource's `Update` ability.

`make:alfakit-relation-manager Post comments` writes a manager from the related table's columns (see [Commands](generators)).

## Nested resources

A nested resource is the alternative to a manager: the related records get full pages under the parent record (`/admin/posts/{post}/comments`, `/create`, `/{record}/edit`) instead of modals. It is a `Resource` whose `parent()` names the parent resource and its has-many relationship:

```rust
fn parent(&self) -> Option<ParentResource> {
    Some(ParentResource::new("posts", "comments"))
}
```

A record that is not under the parent answers 404. Link to it from the parent's table with a record action:

```rust
Action::make("comments")
    .label("Comments")
    .icon("message-square")
    .record_url(|record| record.map(|record| format!("/admin/posts/{}/comments", record.key_string())))
```

`make:alfakit-resource Comment --nested=Post` generates one. See [Resources](resources#nested-resources).

## Not ported

- Relation managers show on the edit page only, not on the view page.
- Relation groups (several managers in one tab) and `ManageRelatedRecords` pages.
- Saving a `Repeater` or a multiple `Select` into a relationship.

The [PHP relation managers page](../resources/relation-managers) and [nested resources page](../resources/nested-resources) explain the concepts in more depth; the Rust signatures are on [docs.rs](https://docs.rs/alfakit/latest/alfakit/relations/index.html).
