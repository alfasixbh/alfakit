---
title: Testing AlfaKit panels in Laravel Go
description: Test AlfaKit for Laravel Go panels over HTTP with Laravel Go's test client, reading page props and posting actions with the context token.
php: advanced/testing
---

# Testing AlfaKit panels in Laravel Go

AlfaKit for Laravel Go has no testing helpers of its own. Panels are tested like any Laravel Go page: with the framework's HTTP test client (`go.laravel.com/laraveltest`), reading the Inertia page's props and posting to the panel's action endpoint as the renderer does. The examples are taken from the module's playground tests, which run against its `/admin` panel and Posts resource. See Laravel Go's testing guide for the client itself; the PHP package's [Testing](../advanced/testing) page covers its own helpers, which have no Go counterpart.

## A test client

A new Laravel Go application has a `tests` package whose `New` returns a client for the application with a fresh database:

```go
func New(t testing.TB, with ...laraveltest.Option) *laraveltest.Client {
	with = append([]laraveltest.Option{
		laraveltest.Env(map[string]string{"APP_ENV": "testing", "SESSION_DRIVER": "memory", "QUEUE_CONNECTION": "sync"}),
		laraveltest.RefreshDatabase,
	}, with...)

	return laraveltest.New(t, bootstrap.Options(), with...)
}
```

## Signing in

Create a user with a factory and act as them:

```go
func signedIn(t *testing.T) (*laraveltest.Client, models.User) {
	client := tests.New(t)
	user := client.Create(factories.User, func(u *models.User) { u.Name = "Ada Admin" })
	return client.ActingAs(&user), user
}

func TestGuestsGoToTheSignInPage(t *testing.T) {
	tests.New(t).WithoutRedirects().Get("/admin/posts").AssertRedirect("/admin/login")
	tests.New(t).WithHeader("Accept", "application/json").Get("/admin/posts").AssertUnauthorized()
}
```

## Reading a page

A full visit returns the HTML with the Inertia page inside, so its props can be checked by dot path. Panel pages carry the panel in `alfakit` and the page in `page`:

```go
func TestTheListPage(t *testing.T) {
	client, _ := signedIn(t)

	res := client.Get("/admin/posts").AssertOK().
		AssertProp("alfakit.id", "admin").
		AssertProp("alfakit.user.name", "Ada Admin").
		AssertProp("page.title", "Posts").
		AssertProp("page.content.0.type", "Table").
		AssertProp("page.headerActions.0.url", "/admin/posts/create")

	records := res.Prop[[]map[string]any]("page.content.0.records")
	_ = records
}
```

Table state is in the query string, so search, sort and pagination are tested with URLs: `client.Get("/admin/posts?search=post+1&sort=title&direction=desc")`.

## Running actions

Every form submit, row action and modal posts to `/{panel}/_alfakit/actions` with the page's context token from `page.token`. Post as an Inertia visit does (with `Accept: text/html`), so that validation errors redirect back as they do in the browser:

```go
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

func TestCreatingAPost(t *testing.T) {
	client, user := signedIn(t)
	token := client.Get("/admin/posts/create").AssertOK().Prop[string]("page.token")

	visit(t, client.WithoutRedirects(), "/admin/_alfakit/actions", map[string]any{
		"token": token, "action": "create",
		"data": map[string]any{"title": "  Fresh  ", "status": "review", "is_featured": true, "author_id": fmt.Sprint(user.ID), "body": ""},
	}).AssertFound()

	client.AssertDatabaseHas("posts", db.Values{"title": "Fresh", "status": "review", "is_featured": true, "author_id": user.ID, "body": nil})
}
```

The body names the `action` and, for row actions, the `component` (`"table"`) and the `record` key. Validation errors come back on the next page:

```go
visit(t, client.From("/admin/posts/create").WithoutRedirects(), "/admin/_alfakit/actions",
	map[string]any{"token": token, "action": "create", "data": map[string]any{"title": "", "status": "nope"}}).
	AssertRedirect("/admin/posts/create")

client.Get("/admin/posts/create").AssertOK().
	AssertProp("errors.title", "The title field is required.").
	AssertProp("errors.status", "The selected status is invalid.")
```

A JSON request (`PostJSON` with `Accept: application/json`) gets a 422 with the errors instead, which `AssertUnprocessable()` and `AssertJSONPath("errors.title.0", "…")` check. Toasts are flashed: `AssertFlash("alfakitNotifications.0.title", "Created")` on the next page.

## Modals

A modal's schema is a JSON `GET` to `/{panel}/_alfakit/actions/modal` with the token, the action and the record:

```go
client.WithHeader("Accept", "application/json").
	Get("/admin/_alfakit/actions/modal?" + url.Values{"token": {token}, "action": {"delete"}, "record": {"1"}}.Encode()).
	AssertOK()
```

## In the browser

The playground also walks its panels in Chrome with Playwright scripts. Those scripts are part of the module's repository, not a published tool; for your own application, any browser testing tool works against `./app serve`.
