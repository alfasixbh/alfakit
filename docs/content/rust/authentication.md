---
title: Authentication and languages in AlfaKit for Laravel Rust
description: Sign-in, registration, password reset and profile pages for a Laravel Rust panel, and its languages, right-to-left layout and translations.
php: panels/authentication
---

# Authentication and languages in AlfaKit for Laravel Rust

## The installer's sign-in page

By default the sign-in page belongs to your application. `alfakit:install` writes it: a React page (`resources/js/pages/Alfakit/Login.tsx`) and two routes in `src/admin/auth.rs`. The `show` handler carries `#[laravel::auth::page(login)]`, so guests of any page that needs a signed-in user are sent there; `store` validates the credentials, calls Laravel Rust's `Auth::attempt` (with "remember me") and opens the panel with a full page load. The panel points at it with `login_url("/admin/login")`, which is also where signing out lands.

You can replace it with any sign-in of your own: mark the page with `#[laravel::auth::page(login)]` and set `login_url()`. `alfakit:doctor` checks that such a page exists.

## AlfaKit's authentication pages

The crate also ports PHP's authentication pages as AlfaKit pages, so an application needs no sign-in page of its own. The installer does not use them yet: to switch, replace `login_url(...)` with `login()` on the panel and remove the generated `auth.rs` routes and `Login.tsx` page.

```rust
use alfakit::prelude::*;
use laravel::db::{self, Values, col};
use laravel::mail::Address;
use laravel::model::create;

impl From<&User> for Address {
    fn from(user: &User) -> Self {
        Address::new(&user.email)
    }
}

fn register(data: Registration) -> BoxFuture<'static, laravel::Result<User>> {
    Box::pin(async move {
        let hash = laravel::hash::make(&data.password).await?;

        create!(User { name: data.name, email: data.email, password: hash }).await
    })
}

fn update_profile(user: User, update: ProfileUpdate) -> BoxFuture<'static, laravel::Result<()>> {
    Box::pin(async move {
        db::table("users")
            .filter(col("id").eq(user.id as i64))
            .update(Values::new().set("name", update.name).set("email", update.email).set("updated_at", laravel::now()))
            .await?;

        Ok(())
    })
}

Panel::<User>::new("admin")
    .login()
    .registration(register)
    .password_reset()
    .profile(update_profile)
    .resource(posts::PostResource)
    .routes(route);
```

| Method                        | Page                                         | Notes                                                                                                                       |
| ----------------------------- | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `login()`                     | `/admin/login`                               | Five failed attempts a minute per panel and email, then a "too many attempts" error                                         |
| `login_route_slug("sign-in")` | `/admin/sign-in`                             |                                                                                                                             |
| `registration(create)`        | `/admin/register`                            | `create` stores the user from a validated `Registration` (name, email, plain `password` to hash); the new user is signed in |
| `password_reset()`            | `/admin/password-reset/request` and `/reset` | Laravel Rust's password broker; the link email is queued. Needs `&User: Into<Address>`                                      |
| `password_reset_with(send)`   | the same                                     | Send the link yourself                                                                                                      |
| `profile(update)`             | `/admin/profile`                             | Name and email go to `update`; password changes go through Laravel Rust's `Auth`                                            |
| `users_table("admins")`       |                                              | Where registration and the profile check that an email is unique (`users`)                                                  |
| `revealable_passwords(false)` |                                              | No show/hide button on password fields                                                                                      |

`login_url()` switches back to a sign-in page of your own. Multi-factor authentication and email verification pages are not ported.

## Languages

A panel has languages, a switcher and per-language formatting:

```rust
Panel::<User>::new("admin")
    .locales(["en", "ar"])
    .default_locale("en")
    .language_switcher(SwitcherPosition::Topbar)
    .currency("EUR")
    .timezone("Europe/Berlin")
    .routes(route);
```

| Method                                         | What it does                                                              |
| ---------------------------------------------- | ------------------------------------------------------------------------- |
| `locales([...])`                               | Language codes, or `Locale::new("ar").label("Arabic")` for a custom label |
| `default_locale(code)`                         | The language until the user or the browser picks one                      |
| `locale_switcher(false)`                       | No switcher (default: on with more than one language)                     |
| `language_switcher(position)`                  | `SwitcherPosition::UserMenu` (default), `Topbar`, `Both` or `Hidden`      |
| `detect_browser_locale(false)`                 | Don't pick from `Accept-Language`                                         |
| `currency("EUR")`, `timezone("Europe/Berlin")` | How money and dates are shown                                             |

The user's choice is kept in the session. Each language's label, direction and first day of the week come from the crate's language data; `Locale::rtl(true)` and `first_day_of_week()` override them.

### Right to left

A right-to-left language (Arabic, Persian) sets the page direction; the renderer's layouts are written with logical CSS, so the panel mirrors without changes on your side. Keep your own frontend components direction-neutral as the [PHP RTL guide](../localization/rtl) describes.

### Translations

The crate bundles AlfaKit's strings, converted from the PHP package's language files, in 13 languages: Arabic, German, English, Spanish, Persian, French, Italian, Japanese, Dutch, Brazilian Portuguese, Russian, Turkish and Simplified Chinese. A missing line falls back to English, then to the key. The panel's own text (navigation, user menu, page chrome) and the authentication pages are translated; text sent by tables, forms, actions and infolists is still English (each module keeps it in one place for translation later), and dates are formatted in English. Your own labels are plain strings: translate them in your code. `scope.t("auth.login.title")` returns one of AlfaKit's own strings in the request's language.

See the [PHP authentication page](../panels/authentication) and [localization overview](../localization/overview) for the concepts.
