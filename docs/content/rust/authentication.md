---
title: Authentication and languages in AlfaKit for Laravel Rust
description: Sign-in, registration, password reset and profile pages for a Laravel Rust panel, and its languages, right-to-left layout and translations.
php: panels/authentication
---

# Authentication and languages in AlfaKit for Laravel Rust

## Authentication pages

A panel serves its own authentication pages, ported from the PHP package, so your application needs no sign-in page of its own. `alfakit:install` turns on three of them in the panel it writes, `.login().password_reset().profile(update_profile)`, and writes `impl From<&User> for laravel::mail::Address` for the password reset email. Each panel made by `make:alfakit-panel` gets its own.

The example below is the full set. In a panel written by the installer, `update_profile` and the `Address` implementation already exist: add `register` and `.registration(register)`.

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

| Method                        | Page                                         | Notes                                                                                                                               |
| ----------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `login()`                     | `/admin/login`                               | Five failed attempts a minute per panel and email, then a "too many attempts" error                                                 |
| `login_route_slug("sign-in")` | `/admin/sign-in`                             |                                                                                                                                     |
| `registration(create)`        | `/admin/register`                            | `create` stores the user from a validated `Registration` (name, email, plain `password` to hash); the new user is signed in         |
| `password_reset()`            | `/admin/password-reset/request` and `/reset` | Laravel Rust's password broker; the link email is queued (run `laravel queue:work`, or `laravel dev`). Needs `&User: Into<Address>` |
| `password_reset_with(send)`   | the same                                     | Send the link yourself                                                                                                              |
| `profile(update)`             | `/admin/profile`                             | Name and email go to `update`; password changes go through Laravel Rust's `Auth`                                                    |
| `users_table("admins")`       |                                              | Where registration and the profile check that an email is unique (`users`)                                                          |
| `revealable_passwords(false)` |                                              | No show/hide button on password fields                                                                                              |

In development, the starter's `MAIL_MAILER=log` sends no mail: the password reset email, with its link, is written to the output of the queue worker that sends it (`laravel queue:work`, or the worker `laravel dev` starts). Set a real mailer in `.env` to deliver it.

To use a sign-in page of your own instead, mark its handler with `#[laravel::auth::page(login)]` and replace `login()` with `login_url("/login")`; guests are sent there and signing out lands there. `alfakit:doctor` checks that each panel has `login()` or `login_url()`. Multi-factor authentication and email verification pages are not ported.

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

| Method                                         | What it does                                                                          |
| ---------------------------------------------- | ------------------------------------------------------------------------------------- |
| `locales([...])`                               | Language codes, or `Locale::new("ar").label("Arabic")` for a custom label             |
| `default_locale(code)`                         | The language until the user or the browser picks one                                  |
| `locale_switcher(false)`                       | No switcher (default: on with more than one language)                                 |
| `language_switcher(position)`                  | `SwitcherPosition::UserMenu` (default), `Topbar`, `Both` or `Hidden`                  |
| `detect_browser_locale(false)`                 | Don't pick from `Accept-Language`                                                     |
| `currency("EUR")`, `timezone("Europe/Berlin")` | The default currency and timezone of money and date columns, entries and date pickers |

The user's choice is kept in the session. Each language's label, direction and first day of the week come from the crate's language data; `Locale::rtl(true)` and `first_day_of_week()` override them.

### Right to left

A right-to-left language (Arabic, Persian) sets the page direction; the renderer's layouts are written with logical CSS, so the panel mirrors without changes on your side. Keep your own frontend components direction-neutral as the [PHP RTL guide](../localization/rtl) describes.

### Translations

The crate bundles AlfaKit's strings, converted from the PHP package's language files, in 13 languages: Arabic, German, English, Spanish, Persian, French, Italian, Japanese, Dutch, Brazilian Portuguese, Russian, Turkish and Simplified Chinese. A missing line falls back to English, then to the key. Everything AlfaKit sends is in the request's language: the panel, the authentication pages, tables, actions, filters, summaries and notifications, and the text forms and infolists send (Yes/No options, "and N more", key-value labels, add buttons, upload and other field messages). Plural lines follow each language's plural rules (six forms in Arabic, three in Russian).

Dates are written as Carbon writes them in these 13 languages: month and day names, meridiems, ordinals, `L…` formats, native digits in Persian and relative times (`منذ 3 أيام`), for `date()`, `date_time()`, `iso_date()`, `since()` and their tooltips on table columns and infolist entries. Another language's dates are English. Numbers and money follow the request's language for English, German, French, Dutch and Hindi (India); other languages, Arabic included, use English digits and separators, and table summaries are formatted in English.

Your own labels are plain strings: translate them in your code. `scope.t("auth.login.title")` returns one of AlfaKit's own strings in the request's language.

### Validation messages

Laravel's validation messages are in the request's language, from the Laravel Lang lines (the ones `php artisan lang:add` publishes for PHP) that the crate embeds for every shipped language but English. Forms (pages, modals, wizard steps), editable table cells, tags items, the authentication pages and the language switcher use them, and a message names the field by its label: "حقل العنوان مطلوب.". The authentication pages label their fields as PHP's pages do, so English says "The email address field is required.".

To validate in a language yourself, pass the scope's translator to `alfakit::validation::validate_in(&scope.translator, &data, rules)`; `validate` is English. Rules Laravel Lang has no line for (`after_today`, `before_today`, `today_or_after`, `today_or_before`, `allowed_keys`, `required_keys`, password strength) and rules with a message of their own keep Laravel Rust's or AlfaKit's text. Laravel's password reset "invalid token" message is English.

See the [PHP authentication page](../panels/authentication) and [localization overview](../localization/overview) for the concepts, and the [API reference on docs.rs](https://docs.rs/alfakit) for the Rust signatures.
