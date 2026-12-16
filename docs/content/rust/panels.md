---
title: Panels in AlfaKit for Laravel Rust
description: Configure a panel with the Panel builder, register its routes, run several panels and connect your user type with HasPanelUser.
php: panels/configuration
---

# Panels in AlfaKit for Laravel Rust

A panel is a `Panel<U>` built in a function that registers its routes. `U` is your user type. `alfakit:install` writes one in `src/admin/mod.rs`; `make:alfakit-panel` writes more (see [Commands](generators)).

```rust
use alfakit::prelude::*;
use laravel::routing::Router;

use crate::models::User;

pub fn routes(route: &mut Router) {
    Panel::<User>::new("admin")
        .path("admin")
        .brand("Acme")
        .root_view("alfakit")
        .login()
        .password_reset()
        .dashboard(dashboard::dashboard())
        .database_notifications()
        .resource(posts::PostResource)
        .resource(comments::CommentResource)
        .routes(route);
}
```

Call the function from `src/routes/web.rs` (`crate::admin::routes(route);`). The panel's pages and its internal endpoints (`/{path}/_alfakit/*`) are registered by `routes()`; they require a signed-in user of type `U`.

## Options

| Method                                     | What it does                                                                                                   |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `Panel::<U>::new(id)`                      | A panel with this id (its path too, unless `path()` is set)                                                    |
| `path(path)`                               | The URL path (`admin` → `/admin`)                                                                              |
| `brand(name)`                              | The name in the sidebar (default: `APP_NAME`)                                                                  |
| `root_view(view)`                          | The root view of a first visit (default `app`; the installer writes `alfakit`)                                 |
| `login()`                                  | AlfaKit's own sign-in page at `/{path}/login` (the installer's default; see [Authentication](authentication))  |
| `login_url(url)`                           | Where guests sign in, when the application has a sign-in page of its own                                       |
| `resource(resource)`                       | Registers a [resource](resources)                                                                              |
| `dashboard(dashboard)`                     | The page at the panel's root (see [Widgets](widgets)); an empty dashboard is there by default                  |
| `without_dashboard()`                      | No dashboard: the root opens the first resource                                                                |
| `page(page)`                               | A custom page at `/{path}/{slug}` (see [Resources](resources#custom-pages))                                    |
| `widgets(widgets)`                         | Widgets of the dashboard                                                                                       |
| `database_notifications()`                 | The notifications bell, refreshed every 30 seconds                                                             |
| `database_notifications_polling(interval)` | The bell with another interval (`"2m"`)                                                                        |
| `slot(name, \|visit\| html)`               | HTML in a renderer slot (`auth.login.form.before`, `sidebar.footer`, …), built per visit; `None` leaves it out |
| `routes(route)`                            | Registers everything; call it last                                                                             |

## Navigation

Each resource is a navigation item. Its trait methods set the icon, group and order:

```rust
impl Resource for PostResource {
    fn navigation_icon(&self) -> &str {
        "file-text" // a Lucide icon name
    }

    fn navigation_group(&self) -> Option<&str> {
        Some("Content")
    }

    fn navigation_sort(&self) -> i32 {
        1
    }
    // …
}
```

A nested resource (see [Resources](resources#nested-resources)) has no navigation item.

## Themes, colours and navigation options

The look, navigation and search are set on the same builder:

```rust
Panel::<User>::new("team")
    .brand("Team")
    .theme("alfakit")
    .colors([("primary", "#0f766e")])
    .navigation_groups(["Content"])
    .user_menu_items([MenuItem::make("Admin panel").icon("users").url("/admin")])
    .resource(posts::PostResource)
    .routes(route);
```

- **Themes:** `theme()` takes a built-in theme: `neutral` (default), `alfakit`, `minimal`, `soft`, `corporate` or `filament`. The CSS ships with the renderer; the server only names it.
- **Design:** `design(dimension, value)`, `layout("topbar")` (`sidebar`, `topbar`, `rail`), `sidebar_variant("floating")`, `density("compact")`, `radius("0.75rem")` (a CSS length), and `font("Inter", FontProvider::Bunny, None)` and `heading_font(…)` with a `FontProvider` (`Bunny`, `Google`, `Local`, `None`; `Local` takes the stylesheet URL as the third argument).
- **Colours and modes:** `colors([(name, css_colour)])`, `dark_mode(enabled, forced)`, `default_theme_mode("dark")`, `theme_switcher(false)`.
- **Branding:** `brand_logo()`, `dark_mode_brand_logo()`, `brand_logo_height()`, `favicon()`.
- **Layout:** `top_navigation(true)`, `sidebar_collapsible_on_desktop(true)`, `sidebar_width("18rem")`, `max_content_width("7xl")`, `breadcrumbs(false)`, `toast_position(ToastPosition::BottomEnd)`.
- **Navigation:** `navigation_groups(["Content"])`, `navigation_items([NavigationItem::make("Docs").url("/docs")])`, `collapsible_navigation_groups(true)`, `user_menu_items([...])`.
- **Search:** `global_search(true)` (a resource's searched columns come from its `globally_searchable_attributes()`, the record title attribute by default) and `command_palette(true)`.
- **Languages:** see [Authentication and languages](authentication#languages).

The [PHP page](../panels/configuration) explains each option; the names match.

## Several panels

Build one `Panel` per area, each with its own id and path, and call each `routes()`:

```rust
pub fn routes(route: &mut Router) {
    Panel::<User>::new("admin").resource(posts::PostResource).routes(route);
    Panel::<User>::new("team").path("team").resource(posts::PostResource).routes(route);
}
```

Panels share nothing at runtime: each route captures its own panel, and a context token issued by one panel is refused by another with a 403. `make:alfakit-panel team` writes `src/team/mod.rs` with its own sign-in, password reset and profile pages (`/team/login`).

## The user type

A panel works with any user type that implements `HasPanelUser`, which extends Laravel Rust's `Authenticatable`. The installer writes it for `crate::models::User`:

```rust
impl HasPanelUser for User {
    fn panel_user(&self) -> PanelUser {
        PanelUser { key: self.id.into(), name: self.name.clone(), email: self.email.clone(), avatar: None }
    }
}
```

`PanelUser` is what the panel shows (name, email, avatar URL) and how it identifies the user (`key`). It is available while building schemas as `scope.user`, for example to [authorise](resources#authorization) a resource. Override `notifiable_type()` if your database notifications are stored under a morph class other than `App\Models\User`.

Implement it for each user type you sign in: two panels can use two different types.

The [`Panel` builder on docs.rs](https://docs.rs/alfakit/latest/alfakit/panel/struct.Panel.html) lists every option with its arguments.
