# @alfakit/core

## 0.2.21

### Patch Changes

- Development dependencies updated (tsdown 0.23.9).

## 0.2.20

### Patch Changes

- `moneyEditText()`, `moneyDisplayText()` and `applyMoneyEditText()` for the money input, and the helpers behind the renderers' built-in `Error` page.

## 0.2.19

### Patch Changes

- Development dependencies updated; no change to the package itself.

## 0.2.18

### Patch Changes

- `fileUploadAcceptsType()`: refuses a file in the browser only when the field accepts wildcard types alone and the file's type is in none of their families; anything else is left to the server.

## 0.2.17

### Patch Changes

- Add `fileUploadRoom()`, which counts only files still uploading without an error toward `maxFiles`.

## 0.2.16

### Patch Changes

- Visit through the app's Inertia adapter's router when a renderer passes it to `setInertiaRouter()`, so AlfaKit and the adapter share one router even when npm installs two copies of `@inertiajs/core`. `@inertiajs/core` is now a peer dependency (`^3.0.0`).

## 0.2.15

### Patch Changes

- Follow a field action's or page method's `redirect` to another origin with a full page load (`followRedirect()`), for the redirect rule of AlfaKit 0.2.15.

## 0.2.14

### Patch Changes

- No changes; released together with the PHP packages.

## 0.2.13

### Patch Changes

- No changes; released together with the other packages.

## 0.2.12

### Patch Changes

- No changes; released together with the PHP packages.

## 0.2.11

### Patch Changes

- No changes; released together with the PHP packages.

## 0.2.10

### Patch Changes

- No changes; released together with the PHP packages.

## 0.2.9

### Patch Changes

- No changes; released together with the PHP packages.

## 0.2.8

### Patch Changes

- `setRequestTimeout()`, `RequestTimeoutError` and the `timeout` option of `requestJson()`; `installExpiredPageNotice()`, `setExpiredPageGuard()` and `hasUnsavedWork()`.

## 0.2.7

### Patch Changes

- Forms: `isField()` recognises custom fields, so a `live()` custom field refreshes and wizards, tabs and fused groups see its error. `contentGridClasses()` no longer adds a one-column class on wide containers.
- Markdown editor: nested lists, ordered list starts, code languages, hard breaks, escaped typed characters and table cells survive the conversion; clearing a link inside the link removes it.
- CMS autosave saves edits made during a running save before `flush()` resolves. The colour parser reads `#rrggbbaa`, space-separated `rgb()` and `hsla()`.
- Spreadsheet, key bindings, masks (Arabic and Persian digits), push subscriptions, the image editor's export and IME handling fixed; see the main changelog.
- New: `escapeHtml()`, `applyTextEditNatively()`, `FILE_UPLOADS_MEMORY`, `isLocalHostname()`, `isPlainEnter()`, `unreadCountLabel()`.

## 0.2.6

### Patch Changes

- Live refreshes of two fields no longer cancel each other: the second waits for the first, so both `afterStateUpdated()` hooks apply.
- `interpolate()` keeps `$` in replacement values; `LocaleFormatter.date()` shows a date without a time as that day in every timezone; `parseNumber()` reads the minus sign of formatted numbers.
- `TableSelection.selectAll()` keeps the ticked rows as the fallback when a row is unticked afterwards; nested modals that share an action name are addressed by the innermost one.
- Table URLs send an empty `filters` key when the filters are cleared and one has a default.
- New helpers: `bulkSelectOptions()`, `wizardSearch()`, `clampWizardStep()`.
- Helpdesk: the inbox refresh keeps the pages loaded with "Load more", text typed during a send is kept, and a chat poll no longer overwrites a just-sent message. Translation manager: a refresh keeps the cell being edited.

## 0.2.5

### Patch Changes

- No frontend changes; released with `alfasix/alfakit` 0.2.5 (custom page form buttons and the Filament migration).

## 0.2.4

### Patch Changes

- `FormStore` stops a submit while a picked file failed to upload (`failUpload()`, `forgetFailedUpload()`, a `blocked` callback on `whenSettled()`).
- Back pressed twice quickly refreshes the page it lands on when records changed.

## 0.2.3

### Patch Changes

- Container-based layouts for table records (`recordGridColumnsClasses`, `recordColumnSpanClasses`, Split from the record width), `TOPBAR_END_SLOT_CLASS`, `CmsPageApiResponse`, starter-kit direction applied only from the server prop.

## 0.2.2

### Patch Changes

- Starter-kit document direction (`alfakitDocument`, starter-kit-document helpers), `isolationDirection()` for numbers and money in RTL, container-based `contentGridClasses()`, and the reload of a page restored by Back is cancelled on the next Back or Forward.

## 0.2.0

### Minor Changes

- CMS site design and block style types and helpers (`cmsDesignCss`, `cmsDesignLinks`, `cmsBlockAttributes`); `FormStore.trackUpload()` so submits wait for uploads in progress; Kanban drops on a refused column return the card with a message; FileUpload accepted-type labels.

## 0.1.13

### Patch Changes

- Released with AlfaKit 0.1.13 to keep the npm and PHP versions the same (no core changes).

## 0.1.12

### Patch Changes

- Starter kit sidebar items keyed by URL (language and tenant switches no longer leave links pointing at the old page or tenant); upload previews kept after a round trip; chart registries shared by a second copy of core under `npm run dev`; conflict banner finds forms inside relation-manager tabs; presence joins an already-subscribed channel; saved views and column changes count as mutations for Back; starter kit toasts reach the kit's toaster.

## 0.1.11

### Patch Changes

- A page restored by Back after a save is loaded fresh, so forms show the saved values. Actions that return a file download it (`startDownload()`); pages restored by Back after a save reload; lazy widgets that fail show a retry; toasts and the inspector follow the host page's side in right-to-left starter kits (`overlayPlacementDirection()`); icon replacements apply during server rendering; dark-mode danger text in starter kits.

## 0.1.10

### Patch Changes

- Pages restored by the browser's Back button reload when records changed since they were shown (and starter kits drop prefetched pages after a save); list-tab state on cell edits, reordering, wizard steps and field actions; single-use undo tokens; multi-key shortcut recording; starter-kit user menu links and Web Push toggle; translatable `live()` fields; deferred tables outside panels; mobile slide-over translate fix.

## 0.1.9

### Patch Changes

- Row actions' modal requests send the table state, so modals work on any list tab; `standalone.css` status colours pass WCAG AA; standalone components get their own action runner and form id prefix.

## 0.1.8

### Patch Changes

- The starter kit header components' panel data is cached per language, so after a language switch they show the new language (used by `<AlfakitLanguageSwitcher />`).

## 0.1.7

### Patch Changes

- Released with AlfaKit 0.1.7 to keep the npm and PHP versions the same (no frontend changes).

## 0.1.6

### Patch Changes

- Released with AlfaKit 0.1.6 (the npm and PHP versions now match). Fixes from the full verification in React, Vue and Svelte: starter-kit copilot, dashboard widgets and discovered components, per-item form errors, stable template schemas in new blocks, CSP nonces, WCAG AA badge contrast, plural kanban counts and more (see the AlfaKit changelog for 0.1.6).

## 0.1.2

### Patch Changes

- Fixes from end-to-end QA in React, Vue and Svelte: modal field ids, errors in hidden tabs, per-row action spinners, one-time-code paste, RTL fixes (colours, key bindings, calendar), localised file sizes and named upload buttons, select placeholders, single toasts in starter kits, readable tab query values, enum group titles, tenant menu labels, Svelte hydration gate, plugin styles in starter-kit mode, and more (see the AlfaKit changelog for 0.1.2).

## 0.1.1

### Patch Changes

- Vue: icons and lazily loaded components no longer cause hydration mismatches when another app on the page already loaded them. Package READMEs show the Alfa Six logo on npm.
