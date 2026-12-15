---
title: Testing AlfaKit panels in Laravel Go
description: Test AlfaKit for Laravel Go panels over HTTP with Laravel Go's test client, reading page props and posting actions with the context token.
php: advanced/testing
---

# Testing AlfaKit panels in Laravel Go

AlfaKit for Laravel Go has no testing helpers of its own. Panels are tested like any Laravel Go page: with the framework's HTTP test client (`go.laravel.com/laraveltest`), reading the Inertia page's props and posting to the panel's action endpoint as the renderer does. The examples test a Posts resource like the one in the [installation quick start](installation#6-add-a-resource-build-and-sign-in) (`title`, `body`, `is_published`, `user_id`) on the `/admin` panel. See Laravel Go's testing guide for the client itself, and the [API reference](https://pkg.go.dev/github.com/alfasixbh/alfakit-go) for the panel's types; the PHP package's [Testing](../advanced/testing) page covers its own helpers, which have no Go counterpart.

## A test client

A new Laravel Go application has a `tests` package (`tests/tests.go`) whose `New` returns a client for the application with a fresh database, and a `tests/feature` folder for tests. `New` looks like this (the starter's sets a few more environment values):

```go
func New(t testing.TB, with ...laraveltest.Option) *laraveltest.Client {
	with = append([]laraveltest.Option{
		laraveltest.Env(map[string]string{"APP_ENV": "testing", "SESSION_DRIVER": "memory", "QUEUE_CONNECTION": "sync"}),
		laraveltest.RefreshDatabase,
	}, with...)

	return laraveltest.New(t, bootstrap.Options(), with...)
}
```

Tests use their own database, so your development data is left alone. Run them with `go test ./tests/...`.

## A complete test file

Save this as `tests/feature/posts_test.go`. It holds the helpers the rest of the page uses (`signedIn` and `visit`) and one test of each kind:

```go
package feature_test

import (
	"encoding/json"
	"fmt"
	"net/url"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/laraveltest"
	"go.laravel.com/webtest"

	"app/database/factories"
	"app/models"
	"app/tests"
)

// signedIn is a client acting as a new user.
func signedIn(t *testing.T) (*laraveltest.Client, models.User) {
	client := tests.New(t)
	user := client.Create(factories.User, func(u *models.User) { u.Name = "Ada Admin" })
	return client.ActingAs(&user), user
}

// visit posts as the renderer does: an Inertia visit, so validation errors redirect back.
func visit(t *testing.T, client *laraveltest.Client, path string, body any) *webtest.Response {
	t.Helper()
	raw, err := json.Marshal(body)
	if err != nil {
		t.Fatal(err)
	}
	return client.WithHeader("X-Inertia", "true").WithHeader("X-Requested-With", "XMLHttpRequest").
		WithHeader("Accept", "text/html, application/xhtml+xml").
		PostBody(path, "application/json", raw)
}

func TestGuestsGoToTheSignInPage(t *testing.T) {
	tests.New(t).WithoutRedirects().Get("/admin/posts").AssertRedirect("/admin/login")
	tests.New(t).WithHeader("Accept", "application/json").Get("/admin/posts").AssertUnauthorized()
}

func TestTheListPage(t *testing.T) {
	client, _ := signedIn(t)

	client.Get("/admin/posts").AssertOK().
		AssertProp("alfakit.id", "admin").
		AssertProp("alfakit.user.name", "Ada Admin").
		AssertProp("page.title", "Posts").
		AssertProp("page.content.0.type", "Table").
		AssertProp("page.headerActions.0.url", "/admin/posts/create")
}

func TestCreatingAPost(t *testing.T) {
	client, user := signedIn(t)
	token := client.Get("/admin/posts/create").AssertOK().Prop[string]("page.token")

	visit(t, client.WithoutRedirects(), "/admin/_alfakit/actions", map[string]any{
		"token": token, "action": "create",
		"data": map[string]any{"title": "Fresh", "user_id": fmt.Sprint(user.ID), "is_published": true},
	}).AssertFound().AssertValid()

	client.AssertDatabaseHas("posts", db.Values{"title": "Fresh", "user_id": user.ID, "is_published": true})
}

func TestARowActionModal(t *testing.T) {
	client, user := signedIn(t)
	id, err := db.Table("posts").InsertGetID(client.Context(), db.Values{"title": "First", "user_id": user.ID})
	if err != nil {
		t.Fatal(err)
	}

	// The list page's token, with component=table for a row action.
	token := client.Get("/admin/posts").AssertOK().Prop[string]("page.token")

	client.WithHeader("Accept", "application/json").
		Get("/admin/_alfakit/actions/modal?" + url.Values{
			"token": {token}, "component": {"table"}, "action": {"delete"}, "record": {fmt.Sprint(id)},
		}.Encode()).
		AssertOK()
}
```

`factories.User` and `models.User` come with the starter. `client.Context()` is a context with the test database, for setting up rows with Laravel Go's query builder.

## Reading a page

A full visit returns the HTML with the Inertia page inside, so its props can be checked by dot path. Panel pages carry the panel in `alfakit` and the page in `page`; `res.Prop[T](path)` reads a prop:

```go
records := client.Get("/admin/posts").AssertOK().Prop[[]map[string]any]("page.content.0.records")
```

Table state is in the query string, so search, sort and pagination are tested with URLs: `client.Get("/admin/posts?search=post+1&sort=title&direction=desc")`.

## Running actions

Every form submit, row action and modal posts to `/{panel}/_alfakit/actions` with a context token from `page.token`. Take the token from the page the button is on: the create page for `create`, the edit page for `save`, the list page for row, header and bulk actions. Post as an Inertia visit does (`visit` above, with `Accept: text/html`), so that validation errors redirect back as they do in the browser.

The body names the `action`; a row action also names the `component` (`"table"`) and the `record` key, and a bulk action the `records`. Check the response before the database: a saved form redirects without errors (`AssertFound().AssertValid()`), while a form that fails validation redirects back with its errors, which the failing assertion prints:

```go
visit(t, client.From("/admin/posts/create").WithoutRedirects(), "/admin/_alfakit/actions",
	map[string]any{"token": token, "action": "create", "data": map[string]any{"title": ""}}).
	AssertRedirect("/admin/posts/create")

client.Get("/admin/posts/create").AssertOK().
	AssertProp("errors.title", "The title field is required.")
```

A JSON request (`PostJSON` with `Accept: application/json`) gets a 422 with the errors instead, which `AssertUnprocessable()` and `AssertJSONPath("errors.title.0", "…")` check. Toasts are flashed: `AssertFlash("alfakitNotifications.0.title", "Created")` on the next page.

## Modals

A modal's schema is a JSON `GET` to `/{panel}/_alfakit/actions/modal` with the same token, `action` and, for a row action, `component=table` and the `record` (see `TestARowActionModal` above). Without `component=table`, a row action's modal answers 404: the action is looked up on the page, not the table.

## In the browser

The playground also walks its panels in Chrome with Playwright scripts. Those scripts are part of the module's repository, not a published tool; for your own application, any browser testing tool works against `laravel serve`.
