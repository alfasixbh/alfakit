---
title: Testing an AlfaKit panel in Laravel Rust
description: Test panel pages, authorization, forms and record changes with Laravel Rust's HTTP tests, and resource forms and tables as plain values.
php: advanced/testing
---

# Testing an AlfaKit panel in Laravel Rust

The crate has no testing helpers of its own (PHP's Livewire-style helpers are not ported). Panels are ordinary routes, so you test them with Laravel Rust's HTTP tests; forms and tables are plain values, so you can also test them without a server.

## Pages and authorization

A test with `#[laravel::test]` gets a fresh application from your `src/testing.rs`, which refreshes the database in the starter kit. A test file in `tests/` (`tests/admin.rs`, run with `cargo test`) starts with these imports; `create!` builds a user with chosen attributes:

```rust
use laravel::model::create;
use laravel::testing::prelude::*;

use app::models::User;

#[laravel::test]
async fn admins_see_the_posts_list(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/admin/posts")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .has("alfakit")
        .has("page");

    Ok(())
}

#[laravel::test]
async fn guests_are_sent_to_sign_in(app: Application) {
    app.get("/admin/posts").await.assert_redirect();
}
```

Every panel page renders the `Alfakit/Page` component with two props: `alfakit` (the panel: navigation, user, brand) and `page` (the page's schema). Assert on props, not on the component: Laravel Rust's `.component()` also checks that a page file of that name exists in `resources/js/pages`, and AlfaKit's page lives in the npm package.

A resource's `can()` refusing an ability answers 403, and a missing record 404. With the `can()` of the [Resources page](resources#authorization), which lets only `@example.com` users change posts:

```rust
#[laravel::test]
async fn others_cannot_create_posts(app: Application) -> laravel::Result<()> {
    let user = create!(User::factory() { email: "editor@example.com" }).await?;
    let viewer = create!(User::factory() { email: "viewer@elsewhere.org" }).await?;

    app.get("/admin/posts/create").acting_as(&viewer).await.assert_forbidden();
    app.get("/admin/posts/999/edit").acting_as(&user).await.assert_not_found();

    Ok(())
}
```

## Saving records

Forms and actions post to the panel's `/admin/_alfakit/actions` with the page's sealed context `token`, which is tied to the user and the page. Read the token from the page that holds the form, then post the form's data:

```rust
#[laravel::test]
async fn admins_create_posts(app: Application) -> laravel::Result<()> {
    let user = create!(User::factory() { email: "editor@example.com" }).await?;

    let response = app.get("/admin/posts/create").acting_as(&user).await;
    let page = response.assert_inertia();
    let token = page.prop("page.token").cloned().unwrap_or_default();

    app.post("/admin/_alfakit/actions")
        .acting_as(&user)
        .json(json!({ "token": token, "action": "create", "data": { "title": "Hello", "status": "draft" } }))
        .await
        .assert_redirect_contains("/edit");

    app.assert_database_has("posts", json!({ "title": "Hello", "status": "draft" })).await;

    Ok(())
}
```

A saved create redirects to the new record's edit page, so assert that first: a refused save (invalid data, or a `can()` that says no) redirects back instead, and the database assertion alone would only say the table is empty. The edit page's form uses the action `save` with that page's token; invalid data on either page comes back as session errors, as for a browser.

Other actions are posted the same way with their name, and `record`, `records` (bulk), `data` (a modal form) or `arguments` where they need them; for those, a JSON request answers `200` with `{"result": …}`, or validation errors as 422 with `errors`. A page's header actions use that page's token. Row and bulk actions belong to the list page's table: use the list page's token and add `"component": "table"`, or the endpoint answers 404 ("could not be resolved for component [page]"):

```rust
use laravel::db::{self, Values};

#[laravel::test]
async fn editors_publish_and_feature_posts(app: Application) -> laravel::Result<()> {
    let user = create!(User::factory() { email: "editor@example.com" }).await?;
    let id = db::table("posts").insert_get_id(Values::new().set("title", "Hello").set("status", "draft"), "id").await?;
    let token = app.get("/admin/posts").acting_as(&user).await.assert_inertia().prop("page.token").cloned().unwrap_or_default();

    // A row action: the record's key.
    app.post("/admin/_alfakit/actions")
        .acting_as(&user)
        .json(json!({ "token": token, "component": "table", "action": "publish", "record": id }))
        .await
        .assert_ok();

    // A bulk action: the selected keys.
    app.post("/admin/_alfakit/actions")
        .acting_as(&user)
        .json(json!({ "token": token, "component": "table", "action": "feature", "records": [id] }))
        .await
        .assert_ok();

    app.assert_database_has("posts", json!({ "id": id, "status": "published", "is_featured": true })).await;

    Ok(())
}
```

`publish` and `feature` are the row action of the [Actions page](actions) and the bulk action of the [Tables page](tables#record-and-bulk-actions).

## Forms and tables without a server

`Form::validated()` runs a form's validation and returns the stored values or the errors, as the endpoint does. Build a `Scope` for the operation you test (the application argument only sets up Laravel Rust for the test):

```rust
use alfakit::prelude::*;
use laravel::testing::prelude::*;

#[laravel::test]
async fn titles_are_required(_app: Application) {
    let scope = Scope::new("admin", PanelUser::default()).with_operation(Operation::Create);
    let form = app::admin::post::PostResource.form(&scope);
    let data = json!({ "title": null }).as_object().cloned().unwrap();

    let errors = form.validated(&data, &scope).await.unwrap().unwrap_err();

    assert_eq!(errors["title"], "The title field is required.");
}
```

A form whose fields depend on its state (`required_when`, `visible_when`, conditions built from `scope.get()`, as in [Reactivity](forms#reactivity)) is built from the scope's state, so give the scope the data with `with_state()` before building the form; otherwise the conditions see an empty form:

```rust
#[laravel::test]
async fn published_posts_need_a_date(_app: Application) {
    let data = json!({ "title": "Hello", "status": "published", "published_at": null }).as_object().cloned().unwrap();
    let scope = Scope::new("admin", PanelUser::default()).with_operation(Operation::Create).with_state(data.clone());
    let form = app::admin::post::PostResource.form(&scope);

    let errors = form.validated(&data, &scope).await.unwrap().unwrap_err();

    assert!(errors.contains_key("published_at"));
}
```

Messages are Laravel's validation messages in the scope's language: `Scope::new` is English, and `.with_translator(Translator::new("ar"))` (`alfakit::i18n::Translator`) gives Arabic. The installer declares the panel module as `pub mod admin;`, but `make:alfakit-resource` adds each resource as a private `mod post;`: change it to `pub mod post;` so a test in `tests/` can reach the resource.

## In the browser

For end-to-end tests, run the application (`laravel serve` with a built frontend) and drive it with a browser tool such as Playwright: sign in, open a list, fill a form, check the toast. The renderer is the same `@alfakit/react`, `@alfakit/vue` or `@alfakit/svelte` package the PHP version uses, so selectors that work against a PHP panel work here.

See the [PHP testing page](../advanced/testing) for what the PHP helpers cover, and [Laravel Rust's testing guide](https://laravel.com/rust/docs/testing) for the test client's assertions.
