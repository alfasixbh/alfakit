---
title: Install AlfaKit for Laravel Go
description: Add the AlfaKit Go module and the React renderer to a Laravel Go application and serve your first admin panel.
php: getting-started/installation
---

# Install AlfaKit for Laravel Go

There is no installer command for the Go port yet: setting up a panel is a few manual steps, shown here as the module's own playground application does them.

## Requirements

- Go 1.27 or newer (the module's `go.mod` says `go 1.27`, as Laravel Go does)
- Laravel Go 0.2 (`go.laravel.com v0.2.0`), in an application made with `laravel new example-app --go`
- Node 22.18+ or 24.11+ and npm, for the frontend
- A database Laravel Go supports (PostgreSQL, MySQL, MariaDB or SQLite)

## Add the module

The module is pre-release: it has no tags and is not on the Go module proxy yet, so pin a commit. Once the repository is public:

```bash
go get github.com/alfasixbh/alfakit-go@main
```

Until then, clone the repository next to your application and point Go at the checkout with a `replace` directive in your application's `go.mod`:

```go
require github.com/alfasixbh/alfakit-go v0.0.0

replace github.com/alfasixbh/alfakit-go => ../alfakit-go
```

Then run `go mod tidy`. The package name is `alfakit`; import it under that name:

```go
import alfakit "github.com/alfasixbh/alfakit-go"
```

## Show the user in the panel

A panel is typed by your user model. The pointer to the model must implement `alfakit.HasPanelUser`, which says how the panel shows and identifies the user. In `models/panel_user.go`:

```go
package models

import alfakit "github.com/alfasixbh/alfakit-go"

// PanelUser is how AlfaKit's panels show the user.
func (u *User) PanelUser() alfakit.PanelUser {
	return alfakit.PanelUser{Key: u.ID, Name: u.Name, Email: u.Email}
}
```

`PanelUser` also has `Avatar` (an image URL) and `PreferredLocale` fields.

The panel reads the signed-in user with Laravel Go's session guard, so the web middleware must authenticate the same model. A new Laravel Go application already does this in `bootstrap/app.go`; the playground's middleware are:

```go
Middleware: func(m *laravel.Middleware, cfg *config.Config) {
	m.Web.Append(auth.Session[models.User]{})
	m.Web.Append(inertia.Middleware{Share: share, ErrorPage: "Error"})
},
```

## Create a panel

Declare the panel once, at package level, for example in `admin/admin.go`:

```go
package admin

import (
	alfakit "github.com/alfasixbh/alfakit-go"

	"app/models"
)

var Panel = alfakit.NewPanel[models.User]("admin").
	Brand("Acme").
	ErrorPage("Error").
	Login().
	Resource(Posts{})
```

`NewPanel[models.User]("admin")` serves the panel at `/admin`. `Login()` adds AlfaKit's own sign-in page at `/admin/login`; `ErrorPage("Error")` renders 403 and 404 responses with your application's `Error` Inertia page. `Posts{}` is a [resource](resources).

Register the panel's routes in `routes/web.go`:

```go
func Web(route *routing.Router, cfg *config.Config) {
	route.Get("/", welcome.Show)

	admin.Panel.Routes(route)
}
```

`Routes` adds the panel's pages and its internal endpoints (`/admin/_alfakit/*`). It replaces your application's Inertia middleware with the panel's own on those routes, so the panel gets its own shared props, and sends guests to the sign-in page. Several panels each call their own `Routes`.

## Install the renderer

```bash
npm install @alfakit/react tw-animate-css
```

Import the renderer's styles in `resources/css/app.css` and let Tailwind scan its components:

```css
@import 'tailwindcss';
@import 'tw-animate-css';
@import '@alfakit/react/styles.css';

@source '../../node_modules/@alfakit/react/dist';
@source '../js';
```

Start the app with `createAlfakit` in `resources/js/app.tsx`. It registers the `Alfakit/Page` component every panel page renders; list your application's own Inertia pages under `pages`:

```tsx
import '../css/app.css'
import { createAlfakit } from '@alfakit/react'
import Error from './pages/Error'
import Welcome from './pages/Welcome'

void createAlfakit({
    pages: { Error, Welcome },
})
```

The starter kit's `vite.config.ts` needs no change: AlfaKit uses the same `resources/js/app.tsx` entry.

## The root view

Panels render with the `app` root view (change it with `RootView`). Three changes to the starter kit's `resources/views/app.html` are needed:

- `lang` and `dir` on `<html>` from `.Data.lang` and `.Data.dir`, which the panel sets to the page's language and text direction, so right-to-left languages work;
- a `csrf-token` meta tag;
- the `vite` tag loads only `resources/js/app.tsx`. The starter kit also loads `resources/js/pages/<Component>.tsx`, a file that does not exist for AlfaKit's `Alfakit/Page`.

The playground's root view:

```html
<!DOCTYPE html>
<html lang="{{or .Data.lang "en"}}" dir="{{or .Data.dir "ltr"}}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="csrf-token" content="{{csrfToken}}">
        {{viteReactRefresh}}
        {{vite "resources/js/app.tsx"}}
        {{.Head}}
    </head>
    <body class="antialiased">
        {{.Body}}
    </body>
</html>
```

## Migrations and the first user

The panel needs your `users` table, the sessions table and the tables your resources read; a new application's migrations already create `users` and `sessions`. Add migrations for your own tables as usual. If you turn on the notifications bell with `DatabaseNotifications()`, add one that creates Laravel's `notifications` table with `alfakit.CreateNotificationsTable(ctx)` (see [Actions](actions#notifications)). Then run them:

```bash
laravel migrate
```

There is no command to create an admin user yet. Create one in a seeder, as the playground does, or enable [registration](authentication) on the panel and sign up:

```go
admin, err := factories.User.Create(ctx, func(user *models.User) {
	user.Name = "Ada Admin"
	user.Email = "admin@example.com"
})
```

## Run it

```bash
npm run build
go build -o app . && ./app serve
```

Open `/admin` and sign in. Next, describe your records in [Resources](resources) and configure the panel in [Panels](panels).
