# @alfakit/react

## 0.2.21

### Patch Changes

- lucide-react 1.89 and radix-ui 1.8.4.
- Updated dependencies
  - @alfakit/core@0.2.21

## 0.2.20

### Patch Changes

- `MoneyInput` keeps the selection and caret when it is focused, so editing an existing amount no longer saves a wrong number.
- A built-in `Error` page (`AlfakitErrorPage`) is used when the application passes none to `createAlfakit({ pages })`, so a 403 or 404 page from the server is shown instead of an exception.
- An action modal no longer crashes the page when the server answers the action with such an `Error` page.
- Updated dependencies
  - @alfakit/core@0.2.20

## 0.2.19

### Patch Changes

- The top-bar notification bell reads its unread count to screen readers ("Notifications 3 unread") instead of hiding it behind `aria-label="Notifications"`.
- Dependencies updated: TipTap 3.35, lucide-react 1.88, radix-ui 1.8, Chart.js 4.6, FullCalendar 6.1.22.
- Updated dependencies
  - @alfakit/core@0.2.19

## 0.2.18

### Patch Changes

- FileUpload: a file of a type the field certainly refuses (for example HTML against `image/*`) is rejected in the browser and no longer takes a `maxFiles` place in a mixed batch.
- Updated dependencies
  - @alfakit/core@0.2.18

## 0.2.17

### Patch Changes

- FileUpload: rejected files no longer count toward `maxFiles`, and files picked past the limit show "You can upload up to :count files."
- Updated dependencies
  - @alfakit/core@0.2.17

## 0.2.16

### Patch Changes

- Pass the router of `@inertiajs/react` to `@alfakit/core`, so panels work when npm nests a different `@inertiajs/core` under the adapter than the one AlfaKit gets.

## 0.2.15

### Patch Changes

- Updated dependencies: `@alfakit/core` 0.2.15 (external redirects of field actions and page methods load the page in full).

## 0.2.14

### Patch Changes

- No changes; released together with the PHP packages.

## 0.2.13

### Patch Changes

- The notifications menu no longer re-renders forever on a panel whose `endpoints` leave out the database-notification URLs.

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

- An expired page shows a notice with a Reload button instead of reloading while a form has unsaved changes; `Panel::requestTimeout()` limits background requests.

## 0.2.7

### Patch Changes

- Navigation: new-tab items, badges, the current page and every nested level work in the top navigation's dropdowns and the phone sheets; a parent without a URL is a heading.
- Tables: groups that arrive later stay collapsed with `collapsedGroupsByDefault()`; editable text cells leave the IME's Enter alone; the image column takes `imageWidth`; toasts show server text as text.
- Fields: dragging inside a nested list no longer drags the outer row; table-repeater moves are announced; chart filters reload once on Reset; the dashboard stays in edit mode when the page token changes.

## 0.2.6

### Patch Changes

- Tables: column search boxes follow a search the server changed and send text typed in two columns together; text typed while an older search answer arrives is kept; inline-editable cells follow the server and roll back a refused update.
- Wizards render the persisted step on the server and never run past the last step; `Section::collapsed()` closures win over an earlier click; `CheckboxList` bulk toggles keep locked options; badges draw the after-icon colour and the copy button.
- The theme switcher reads the stored choice after hydration.

## 0.2.5

### Patch Changes

- No frontend changes; released with `alfasix/alfakit` 0.2.5 (custom page form buttons and the Filament migration).

## 0.2.4

### Patch Changes

- A file that failed to upload no longer lets the form save without it: the field asks to remove it or upload it again.
- Back pressed twice quickly refreshes the page it lands on when records changed.

## 0.2.3

### Patch Changes

- Sub-navigation stacks above narrow content; layouts inside table records follow the record's width; the top bar never makes the page scroll sideways; code copy button no longer covers code; empty ColorPicker looks empty; starter-kit header and auth pages mirror in RTL.

## 0.2.2

### Patch Changes

- Starter kits mirror the whole page for right-to-left languages (`useAlfakitDirection()`); Arabic money no longer reordered; card grids follow the table's width; row actions and copy buttons no longer overlap long text.

## 0.2.0

### Minor Changes

- Panel layout stays mounted between pages (no sidebar flicker) and icons render instantly once loaded; CMS Site design and block styles; saving waits for uploads in progress; slider accessible name; starter-kit SSR hydration fixed; contrast of shortcut hints and inactive tabs; Kanban refused drops; friendly file type labels.

## 0.1.13

### Patch Changes

- Starter kit header components bring a toaster to the app's own pages, so push and PWA messages show there; AlfaKit pages keep a single toaster.

## 0.1.12

### Patch Changes

- Wizard submit actions run with the form's state; a second custom rich-editor block no longer replaces the first; extra item actions on browser-added repeater items; "+N" no longer overlaps stacked images; PWA and notification toasts in starter kits; infolist blocks follow their `columns()`.

## 0.1.11

### Patch Changes

- File downloads from actions and `Action::download()` links; MoneyInput keeps out-of-range amounts for validation; translated calendar month buttons; image cells named for screen readers; `StarterKitFullscreenLayout`; customizable dashboards on the kit's `/dashboard`; failed lazy widgets show Retry; standalone headings keep their width.

## 0.1.10

### Patch Changes

- Back after a save shows fresh data; `useAlfakitNavigation().userMenuItems` for starter kits; push toggle in `<AlfakitNotifications />`; rich editor keeps focus after a toolbar group pick; Callout/EmptyState/section footer actions run with the form's state; column manager Reset fix; `<AlfakitComponent>` deferred loading fix.

## 0.1.9

### Patch Changes

- Row action modals work on every list tab; starter kits: the debug panel, "G then D" to the app dashboard and badge contrast; two standalone forms on a page get their own field ids; an `<AlfakitComponent>` in a panel page posts to its own endpoint; tooltips keep the button's `data-slot`; navigation items keyed by URL; modal headers leave room for the close button.
- Updated dependencies
  - @alfakit/core@0.1.9

## 0.1.8

### Patch Changes

- `<AlfakitLanguageSwitcher />`: a drop-in header component for starter kits, so users can switch the panel's language from the app header. `LocaleOptions` is exported for custom switchers.
- Updated dependencies
  - @alfakit/core@0.1.8

## 0.1.7

### Patch Changes

- Released with AlfaKit 0.1.7 to keep the npm and PHP versions the same (no frontend changes).
- Updated dependencies
  - @alfakit/core@0.1.7

## 0.1.6

### Patch Changes

- Released with AlfaKit 0.1.6 (the npm and PHP versions now match). Fixes from the full verification in React, Vue and Svelte: starter-kit copilot, dashboard widgets and discovered components, per-item form errors, stable template schemas in new blocks, CSP nonces, WCAG AA badge contrast, plural kanban counts and more (see the AlfaKit changelog for 0.1.6).
- Updated dependencies
  - @alfakit/core@0.1.6

## 0.1.2

### Patch Changes

- Fixes from end-to-end QA in React, Vue and Svelte: modal field ids, errors in hidden tabs, per-row action spinners, one-time-code paste, RTL fixes (colours, key bindings, calendar), localised file sizes and named upload buttons, select placeholders, single toasts in starter kits, readable tab query values, enum group titles, tenant menu labels, Svelte hydration gate, plugin styles in starter-kit mode, and more (see the AlfaKit changelog for 0.1.2).
- Updated dependencies
  - @alfakit/core@0.1.2

## 0.1.1

### Patch Changes

- Vue: icons and lazily loaded components no longer cause hydration mismatches when another app on the page already loaded them. Package READMEs show the Alfa Six logo on npm.
- Updated dependencies
  - @alfakit/core@0.1.1
