---
title: Panels in AlfaKit for Laravel Go
description: Configure an AlfaKit panel in Go, including its brand, navigation, themes, colours, search and several panels in one application.
php: panels/configuration
---

# Panels in AlfaKit for Laravel Go

A panel is one admin area with its own URL prefix, brand, navigation, look and set of resources. It is a value built once at boot with `alfakit.NewPanel[U]`, where `U` is your user model (see [Installation](installation#the-user-type)). `alfakit:install` writes one in `admin/admin.go`, and `make:alfakit-panel` writes more (see [Generators](generators)). Every option returns the panel, so options chain:

```go
var Panel = alfakit.NewPanel[models.User]("admin").
	Brand("AlfaKit Go").
	ErrorPage("Error").
	Login().
	Locales("en", "ar").
	NavigationGroups("Content").
	UserMenuItems(alfakit.NewMenuItem("Team panel").Icon("users").URL("/team")).
	Page(Reports{}).
	Dashboard(Dashboard()).
	Resource(Posts{}, Drafts{}, Comments{})
```

`Reports`, `Dashboard()`, `Posts`, `Drafts` and `Comments` are defined further down this page and on the [Widgets](widgets), [Resources](resources) and [Relation managers](relation-managers) pages; the complete application they come from is the [playground](https://github.com/alfasixbh/alfakit-go/tree/main/playground). The PHP options are explained in more depth in [Panel configuration](../panels/configuration), and every Go method with its arguments is in the [API reference](https://pkg.go.dev/github.com/alfasixbh/alfakit-go#Panel).

## Identity and brand

| Method                                                                | What it does                                                                |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `Path("backoffice")`                                                  | URL prefix (default: the panel id)                                          |
| `Brand("Acme")`, `BrandNameUsing(func(s *Scope) string)`              | Name in the sidebar and the browser title                                   |
| `BrandLogo(url)`, `DarkModeBrandLogo(url)`, `BrandLogoHeight("2rem")` | Logo images                                                                 |
| `Favicon(url)`                                                        | Favicon                                                                     |
| `HomeURL(url)`                                                        | Where the brand links to                                                    |
| `RootView("alfakit")`                                                 | The root view template (default `app`; the installer writes `alfakit`)      |
| `ErrorPage("Error")`                                                  | Inertia page for 403 and 404 responses                                      |
| `Credit(false)`, `CreditURL(url)`                                     | The AlfaKit credit in the footer                                            |
| `Slot("footer", html)`                                                | Trusted HTML at a named slot                                                |
| `SlotUsing("sidebar.footer", func(s *Scope) string)`                  | Slot HTML built per request (translated text, the time); `""` leaves it out |

## Pages and resources

- `Resource(resources...)` adds [resources](resources).
- `Page(pages...)` adds custom pages: types with `Slug()`, `Title(s)` and `Content(s)` (see below).
- `Dashboard(alfakit.NewDashboard()...)` replaces the default dashboard at the panel root; `WithoutDashboard()` removes it. See [Widgets](widgets).

A custom page returns content blocks. `alfakit.SchemaBlock` turns layout components into one:

```go
type Reports struct{}

func (Reports) Slug() string                  { return "reports" }
func (Reports) Title(s *alfakit.Scope) string { return "Reports" }
func (Reports) Content(s *alfakit.Scope) ([]alfakit.Map, error) {
	return []alfakit.Map{alfakit.SchemaBlock(s, alfakit.NewSection("Summary"))}, nil
}
```

Optional interfaces add a heading (`Heading(s)`), a subheading (`Subheading(s)`), a layout (`Layout()`), a width (`MaxContentWidth()`), access control (`CanAccess(s)`), header actions (`HeaderActions(s)`) and navigation details (`NavigationIcon()`, `NavigationGroup()`, `NavigationSort()`, `NavigationBadge(s)`).

## Navigation

```go
alfakit.NewPanel[models.User]("admin").
	NavigationGroups("Content", alfakit.NewNavigationGroup("Settings").Icon("settings").Collapsed()).
	NavigationItems(alfakit.NewNavigationItem("Docs").Icon("book").URL("https://example.com").OpenURLInNewTab()).
	UserMenuItems(alfakit.NewMenuItem("Team panel").Icon("users").URL("/team"))
```

- `NavigationGroups` orders groups; pass names or `*NavigationGroup` values. Resources and pages join a group with `NavigationGroup()`.
- `NavigationItems` adds links of your own; items take `Group`, `ParentItem`, `Sort`, `Badge` and `Hidden`.
- `Navigation(false)` hides the navigation, `CollapsibleNavigationGroups(false)` stops groups collapsing, `TopNavigation()` moves it to the top bar.
- `UserMenu(show, inTopbar)`, `UserMenuItems`, `UserMenuProfileItem` and `UserMenuLogoutItem` change the user menu.

Icons are Lucide names (`file-text`); Heroicon names such as `heroicon-o-document-text` are mapped to Lucide everywhere, including resources' and pages' `NavigationIcon()`, navigation groups and items, and user menu items. A resource without `NavigationIcon()` gets `file-text`; a custom page gets no icon, as in PHP.

## Themes and colours

```go
alfakit.NewPanel[models.User]("team").
	Theme("alfakit").
	Colors("primary", "#0f766e").
	Font("Inter", alfakit.FontBunny, "").
	Density("compact")
```

- `Theme(name)` picks a built-in theme: `neutral` (default), `alfakit`, `minimal`, `soft`, `corporate` or `filament`. `alfakit.Themes()` lists them.
- `CustomTheme(alfakit.NewTheme("acme").Extends("alfakit").Radius("0.25rem"))` starts your own from a built-in one.
- `Colors` takes name and CSS colour pairs: `Colors("primary", "#4f46e5", "brand", "#ff6600")`. Colour palettes such as PHP's `Color::Amber` are not ported; pass CSS colours.
- `Design(dimension, value)`, `Layout("topbar")`, `SidebarVariant("floating")`, `Density`, `Radius`, `Font`, `HeadingFont` and `Mobile()` set the design dimensions described in [Themes](../design/themes).
- `DarkMode(enabled, forced)`, `DefaultThemeMode("dark")` and `ThemeSwitcher(false)` control light and dark mode.

## Layout and behaviour

These behave as in PHP; the ones that take a `bool` need it, where PHP's argument is optional:

| Method                                                                          | Argument                            |
| ------------------------------------------------------------------------------- | ----------------------------------- |
| `SidebarCollapsibleOnDesktop(true)`                                             | `bool`                              |
| `SidebarFullyCollapsibleOnDesktop()`, `UnsavedChangesAlerts()`                  | none                                |
| `SidebarWidth("20rem")`, `CollapsedSidebarWidth("4.5rem")`                      | a CSS length                        |
| `MaxContentWidth("7xl")`, `SimplePageMaxContentWidth("md")`                     | a width name, as in PHP             |
| `Topbar(false)`, `Breadcrumbs(false)`, `SPA(true)`, `ErrorNotifications(false)` | `bool`                              |
| `ToastPosition(alfakit.ToastBottomEnd)`                                         | an `alfakit.ToastPosition` constant |

## Search and shortcuts

Global search is on by default and searches resources that implement `GloballySearchableAttributes()`. `GlobalSearch(false)` turns it off; `GlobalSearchKeyBindings`, `GlobalSearchDebounce` and `GlobalSearchInSidebar` change it. `CommandPalette(bool)` (on by default when global search is, so `GlobalSearch(false)` also turns the palette off unless you set it), `RecentRecords(n)` and `KeyboardShortcuts(enabled, customizable)` configure the command palette and shortcuts; the palette lists the records each user last opened on a view or edit page (5 by default, kept 30 days in the application's cache). Commands of your own in the command palette are not ported.

## Languages and formatting

`Locales("en", "ar")`, `DefaultLocale`, `LanguageSwitcher(alfakit.SwitcherTopbar)`, `DetectBrowserLocale`, `ResolveLocaleUsing`, `Currency("EUR")` and `Timezone("Europe/Berlin")` are covered in [Authentication and languages](authentication#languages).

## Several panels

An application can have as many panels as it needs. Each has its own routes, context tokens, navigation and sign-in page. `laravel make:alfakit-panel team` writes the second one in `team/team.go` as `team.Panel` and registers its routes; written by hand it looks like this:

```go
// team/team.go
package team

var Panel = alfakit.NewPanel[models.User]("team").
	Brand("Team").
	Theme("alfakit").
	Colors("primary", "#0f766e").
	ErrorPage("Error").
	Login().
	Resource(ReadOnlyPosts{})
```

```go
admin.Panel.Routes(route)
team.Panel.Routes(route)
```

A token issued by one panel is refused by the others. If more than one panel enables password reset or email verification, give the others their own route names with `PasswordResetRouteName` and `EmailVerificationRouteName` (see [Authentication](authentication)).

Not ported: tenancy, plugins, panel domains, PWA, realtime and impersonation. See [Feature parity](parity).
