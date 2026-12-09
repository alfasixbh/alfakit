---
title: Authentication and languages in AlfaKit for Laravel Go
description: Sign-in, registration, password reset, email verification and profile pages, plus languages, right-to-left support and translations in AlfaKit for Laravel Go.
php: panels/authentication
---

# Authentication and languages in AlfaKit for Laravel Go

A panel can serve its own authentication pages, so your application needs no sign-in page of its own. They are AlfaKit pages that post to the panel's action endpoint, and they use Laravel Go's session guard, password broker and mail. The PHP [Authentication](../panels/authentication) page explains the concepts in more depth. The panel `alfakit:install` writes has `Login()`; add the other pages to it as below.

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

Registration and the profile page call your code to write the user, so the panel works with any user model:

```go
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

`PasswordReset()` and `EmailVerification()` queue Laravel Go's own emails (`auth.ResetPasswordEmail`, `auth.VerificationEmail`), so run a queue worker (`./app queue:work`) to send them. To send links another way, use `PasswordResetUsing(send)` or `EmailVerificationUsing(send)` with a function `func(ctx context.Context, user alfakit.PanelUser, link string) error`.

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
- `Currency` and `Timezone` set how money and dates are shown (see [Formatting](infolists-and-layout#formatting)).

## Right to left

The panel passes the language's direction to the root view as `.Data.dir`, and the renderers' layouts are written with logical CSS, so Arabic and Persian panels render right to left. The root view `alfakit:install` writes has `dir="{{or .Data.dir "ltr"}}"` on the `<html>` element; keep it in a root view of your own (see [Installation](installation#4-run-the-installer)). See [Right to left](../localization/rtl).

## Translating your own strings

Every string AlfaKit itself sends is translated with the keys of the PHP package (`auth.login.title`). In your own code, translate with the request's language through the scope:

```go
heading := s.T("panel.resources.create.title", "label", "post") // "Create post" in English
```

`alfakit.NewTranslator("ar")` gives a `Translator` for a fixed language, with `T(key, replace...)`, `Choice(key, count, replace...)` and `Group(name)`. Strings of your own application (labels you pass to fields and columns) are used as given; translate them before passing them in.

The language files are JSON (`lang/<code>.json` in the module), converted from the PHP package's language files. Adding a language to them or overriding lines from the application is not supported yet.
