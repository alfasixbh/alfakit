---
title: Testing an AlfaKit panel in Laravel Rust
description: Test panel pages, authorization, forms and record changes with Laravel Rust's HTTP tests, and resource forms and tables as plain values.
php: advanced/testing
---

# Testing an AlfaKit panel in Laravel Rust

The crate has no testing helpers of its own (PHP's Livewire-style helpers are not ported). Panels are ordinary routes, so you test them with Laravel Rust's HTTP tests; forms and tables are plain values, so you can also test them without a server.

## Pages and authorization

A test with `#[laravel::test]` gets a fresh application from your `src/testing.rs`, which refreshes the database in the starter kit:

```rust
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

A resource's `can()` refusing an ability answers 403, and a missing record 404:

```rust
app.get("/admin/posts/create").acting_as(&viewer).await.assert_forbidden();
app.get("/admin/posts/999/edit").acting_as(&user).await.assert_not_found();
```

## Saving records

Forms and actions post to the panel's `/admin/_alfakit/actions` with the page's sealed context `token`, which is tied to the user. Read the token from the page, then post the form's data:

```rust
#[laravel::test]
async fn admins_create_posts(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    let response = app.get("/admin/posts/create").acting_as(&user).await;
    let page = response.assert_inertia();
    let token = page.prop("page.token").cloned().unwrap_or_default();

    app.post("/admin/_alfakit/actions")
        .acting_as(&user)
        .json(json!({ "token": token, "action": "create", "data": { "title": "Hello", "status": "draft" } }))
        .await;

    app.assert_database_has("posts", json!({ "title": "Hello", "status": "draft" })).await;

    Ok(())
}
```

The edit page's form uses the action `save`; invalid data on either page comes back as session errors, as for a browser. Other actions are posted the same way with their name, and `record`, `records` (bulk) or `arguments` where they need them; for those, a JSON request gets validation errors back as 422 with `errors`.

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

Messages are Laravel's validation messages in the scope's language: `Scope::new` is English, and `.with_translator(Translator::new("ar"))` (`alfakit::i18n::Translator`) gives Arabic. The installer declares the panel module as `pub mod admin;`, but `make:alfakit-resource` adds each resource as a private `mod post;`: change it to `pub mod post;` so a test in `tests/` can reach the resource.

## In the browser

For end-to-end tests, run the application (`laravel serve` with a built frontend) and drive it with a browser tool such as Playwright: sign in, open a list, fill a form, check the toast. The renderer is the same `@alfakit/react`, `@alfakit/vue` or `@alfakit/svelte` package the PHP version uses, so selectors that work against a PHP panel work here.

See the [PHP testing page](../advanced/testing) for what the PHP helpers cover.
