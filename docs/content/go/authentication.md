---
title: Authentication and languages in AlfaKit for Laravel Go
description: Sign-in, registration, password reset, email verification and profile pages, plus languages, right-to-left support and translations in AlfaKit for Laravel Go.
php: panels/authentication
---

# Authentication and languages in AlfaKit for Laravel Go

A panel can serve its own authentication pages, so your application needs no sign-in page of its own. They are AlfaKit pages that post to the panel's action endpoint, and they use Laravel Go's session guard, password broker and mail. The PHP [Authentication](../panels/authentication) page explains the concepts in more depth, and the [API reference](https://pkg.go.dev/github.com/alfasixbh/alfakit-go#Panel) gives every Go signature. The panel `alfakit:install` writes has `Login()`; add the other pages to it as below.

## Authentication pages

```go
var Panel = alfakit.NewPanel[models.User]("admin").
	Login().
	Registration(register).
	PasswordReset().
	EmailVerification().
	Profile(updateProfile)
```

| Option                       | Pages                                                                                            |
| ---------------------------- | ------------------------------------------------------------------------------------------------ |
| `Login()`                    | `/admin/login`; `LoginRouteSlug("sign-in")` changes the URL                                      |
| `Registration(create)`       | `/admin/register`                                                                                |
| `PasswordReset()`            | `/admin/password-reset/request` and `/admin/password-reset/reset/{token}`                        |
| `EmailVerification()`        | `/admin/email-verification/prompt` and the link's `/admin/email-verification/verify/{id}/{hash}` |
| `Profile(update)`            | `/admin/profile` (name, email and password)                                                      |
| `RevealablePasswords(false)` | Removes the show/hide button from password fields                                                |

Guests who open any other panel page are sent to the sign-in page, and come back to the page they wanted after signing in. If your application has its own sign-in page, use `LoginURL("/login")` instead of `Login()`.

### Registration and profile

Registration and the profile page call your code to write the user, so the panel works with any user model. In the panel's file (`admin/admin.go`, next to `Panel`):

```go
import (
	"context"

	alfakit "github.com/alfasixbh/alfakit-go"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/model"

	"app/models"
)

// register stores a new account from the registration page.
func register(ctx context.Context, data alfakit.Registration) (alfakit.HasPanelUser, error) {
	hashed, err := hash.Make(ctx, data.Password)
	if err != nil {
		return nil, err
	}
	user := models.User{Name: data.Name, Email: data.Email, Password: hashed}
	if err := model.Create(ctx, &user); err != nil {
		return nil, err
	}
	return &user, nil
}

// updateProfile saves a new name and email from the profile page.
func updateProfile(ctx context.Context, user alfakit.PanelUser, data alfakit.ProfileUpdate) error {
	_, err := db.Table("users").Where("id", "=", user.Key).
		Update(ctx, db.Values{"name": data.Name, "email": data.Email, "updated_at": date.Now(ctx)})
	return err
}
```

The data is validated before your function runs, and the email must be unique among the users. The panel signs the new user in. A new password from the profile page is saved by the panel with Laravel Go's `auth.UpdatePassword`.

### Password reset and email verification

`PasswordReset()` and `EmailVerification()` queue Laravel Go's own emails (`auth.ResetPasswordEmail`, `auth.VerificationEmail`), so run a queue worker (`laravel queue:work`, `./app queue:work`, or `laravel dev`, which starts one) to send them. In development the starter's `.env` has `MAIL_MAILER=log`, so nothing is delivered: the email, with its link, is printed in the queue worker's log output. To send links another way, use `PasswordResetUsing(send)` or `EmailVerificationUsing(send)` with a function `func(ctx context.Context, user alfakit.PanelUser, link string) error`.

Email verification reads the model's `EmailVerifiedAt` time (or an `EmailVerified` bool); a model with neither has nothing to verify.

Laravel Go builds these links from the routes named `password.reset` and `verification.verify`, and route names are global. When a second panel also enables them, give it other names:

```go
alfakit.NewPanel[models.User]("team").
	Login().
	PasswordReset().PasswordResetRouteName("team.password.reset").
	EmailVerification().EmailVerificationRouteName("team.verification.verify")
```

Multi-factor authentication is not ported: Laravel Go has no one-time codes yet. Invitation-only registration and per-page auth route slugs (other than the login slug) are not ported either.

## Languages

AlfaKit ships its strings in 13 languages: Arabic, German, English, Spanish, Persian, French, Italian, Japanese, Dutch, Brazilian Portuguese, Russian, Turkish and Simplified Chinese (`ar`, `de`, `en`, `es`, `fa`, `fr`, `it`, `ja`, `nl`, `pt_BR`, `ru`, `tr`, `zh_CN`). `alfakit.ShippedLocales()` lists the codes. A panel offers some of them:

```go
alfakit.NewPanel[models.User]("admin").
	Locales("en", alfakit.NewLocale("ar").Label("Arabic")).
	DefaultLocale("en").
	LanguageSwitcher(alfakit.SwitcherTopbar).
	Currency("EUR").
	Timezone("Europe/Berlin")
```

- `Locales` takes codes or `alfakit.NewLocale(code)` values with `Label`, `RTL(bool)` and `FirstDayOfWeek(day)`.
- `LanguageSwitcher` places the switcher: `SwitcherUserMenu` (default), `SwitcherTopbar`, `SwitcherBoth` or `SwitcherHidden`. `LocaleSwitcher(false)` hides it.
- The request's language is, in order: `ResolveLocaleUsing(func(r *web.Request, locales []string) string)`, the user's pick in the switcher, `PanelUser.PreferredLocale`, the `alfakit_locale` cookie, the browser's `Accept-Language` (turn off with `DetectBrowserLocale(false)`), then the default.
- `Currency` and `Timezone` set how money and dates are shown (see [Formatting](infolists-and-layout#formatting)). Money and date columns and entries, `MoneyInput` and `DatePicker` that set none use them.

## Right to left

The panel passes the language's direction to the root view as `.Data.dir`, and the renderers' layouts are written with logical CSS, so Arabic and Persian panels render right to left. The root view `alfakit:install` writes has `dir="{{or .Data.dir "ltr"}}"` on the `<html>` element; keep it in a root view of your own (see [Installation](installation#4-run-the-installer)). See [Right to left](../localization/rtl).

## Translating your own strings

Every string AlfaKit itself sends is translated with the keys of the PHP package (`auth.login.title`). In your own code, translate with the request's language through the scope:

```go
heading := s.T("panel.resources.create.title", "label", "post") // "Create post" in English
```

`alfakit.NewTranslator("ar")` gives a `Translator` for a fixed language, with `T(key, replace...)`, `Choice(key, count, replace...)` and `Group(name)`.

AlfaKit's language files are JSON (`lang/<code>.json` in the module), converted from the PHP package's language files. Adding a language to them or overriding their lines from the application is not supported yet.

### Your application's strings

Go has no app-wide translator, so hand your own strings to the panel. `alfakit.MustLoadTranslations(fsys, "lang")` reads Laravel-style files from an `fs.FS`: `lang/<locale>.json` for JSON strings (`{"Published at": "Publié le"}`) and `lang/<locale>/<group>.json` for a group of keyed lines (`lang/ar/posts.json` with `{"fields": {"title": "العنوان"}}` is the key `posts.fields.title`):

`//go:embed` only reaches files in its own package's folder or below, so keep the files beside the Go file that embeds them; in a panel in `admin/admin.go` that is `admin/lang/ar.json` and `admin/lang/ar/posts.json`:

```go
//go:embed lang
var lang embed.FS

alfakit.NewPanel[models.User]("admin").
	Translations(alfakit.MustLoadTranslations(lang, "lang"))
```

`LoadTranslations` returns the error instead of panicking, and `NewTranslations()` with `AddStrings(locale, lines)` and `AddGroup(locale, group, lines)` builds the set in code. `Translator.Translate(key)` is PHP's `__()` on these strings: the language's JSON string first, then the group line in the language and then in English, else the key as written; a key starting with `alfakit::` reads AlfaKit's strings. `s.Translator().Translate(key)` uses the request's language, and `Translator.WithTranslations` attaches the strings to a translator of your own.

`TranslateLabel()` translates a label the same way, per request, as PHP's `translateLabel()`. The label is the one you set (a key such as `posts.fields.title`) or the one generated from the name ("Published at"):

```go
alfakit.NewTextInput("title").Label("posts.fields.title").TranslateLabel().Required()
```

It exists on fields, entries, layout components (a section's heading included) and builder blocks; PHP's columns, filters and actions have no `translateLabel()`, so neither do Go's. Validation messages and repeater and builder add buttons use the translated label. A tab's slug is still made from the untranslated label.

### Validation messages

Laravel's validation messages are in the request's language, from the Laravel Lang lines (the ones `php artisan lang:add` publishes for PHP) that the module embeds for every shipped language but English. Forms, the schema validate endpoint, editable columns, tags items, the authentication pages and the locale endpoint use them, and a message names the field by its label: "حقل العنوان مطلوب.". The authentication pages label their fields as PHP's pages do, so English says "The email address field is required.".

To validate with Laravel Go directly in a language, use `alfakit.ValidateIn(ctx, s.Translator(), data, rules)` (`Validate` is English), wrap rules with `alfakit.TranslateRules(translator, rules...)`, or read a line with `Translator.ValidationMessage(rule, kind)`. Rules Laravel Lang has no line for (`after_today`, `before_today`, `today_or_after`, `today_or_before`, `allowed_keys`, `required_keys`) and failures with a message of their own keep Laravel Go's or AlfaKit's text.
