import type { Page } from '@playwright/test'
import { createPost, expectToast, uniqueTitle } from '../fixtures/panel'
import { expect, test } from '../fixtures/test'

/**
 * Editing an amount in a `MoneyInput` (beta test of the Rust and Go ports): focusing the field
 * used to rewrite its text ("8.10" → "8.1"), which dropped the selection or caret, so typing
 * appended to the old amount and a wrong amount was saved with a "Saved" toast.
 */
const fee = (page: Page) => page.getByRole('textbox', { name: 'Sponsorship fee' })

async function save(page: Page, amount: string) {
  await page.getByRole('button', { name: 'Save changes', exact: true }).click()
  await expectToast(page, 'Saved')
  await page.reload()
  await expect(fee(page)).toHaveValue(amount)
}

test.describe('money input', () => {
  test('creates, then edits with Tab, a click at the end and fill()', async ({ page }) => {
    await createPost(page, uniqueTitle('Money e2e'))
    const edit = `${new URL(page.url()).pathname}/edit`
    await page.goto(edit)

    // From empty.
    await fee(page).click()
    await page.keyboard.type('8.1')
    await save(page, '8.10')

    // Tab into the field: the whole amount is selected, typing replaces it.
    await page.getByRole('combobox', { name: 'Currency', exact: true }).focus()
    await page.keyboard.press('Tab')
    await expect(fee(page)).toBeFocused()
    await page.keyboard.type('3.10')
    await expect(fee(page)).toHaveValue('3.10')
    await save(page, '3.10')

    // A click at the end of the amount puts the caret there: Backspace clears it.
    const box = await fee(page).boundingBox()
    if (!box) throw new Error('The fee field has no box.')
    await page.mouse.click(box.x + box.width - 4, box.y + box.height / 2)
    await page.keyboard.press('Backspace', { delay: 10 })
    for (let index = 0; index < 5; index++) await page.keyboard.press('Backspace')
    await page.keyboard.type('7.50')
    await expect(fee(page)).toHaveValue('7.50')
    await save(page, '7.50')

    // fill() replaces a whole-number amount ("1.00" used to become "1" on focus).
    await fee(page).fill('1')
    await fee(page).blur()
    await save(page, '1.00')
    await fee(page).fill('2.75')
    await expect(fee(page)).toHaveValue('2.75')
    await save(page, '2.75')

    // Grouped amounts lose their grouping while focused and keep the selection.
    await fee(page).fill('1234.5')
    await fee(page).blur()
    await expect(fee(page)).toHaveValue('1,234.50')
    await page.getByRole('combobox', { name: 'Currency', exact: true }).focus()
    await page.keyboard.press('Tab')
    await expect(fee(page)).toHaveValue('1234.50')
    await page.keyboard.type('99')
    await save(page, '99.00')
  })
})

/** An Inertia page named `Error`, as the Rust and Go ports answer 403 and 404. */
const inertiaError = (url: string, status: number, message: string) => ({
  status,
  headers: { 'X-Inertia': 'true', 'Content-Type': 'application/json', Vary: 'X-Inertia' },
  body: JSON.stringify({
    component: 'Error',
    props: { errors: {}, error: { status, message } },
    url,
    version: null,
  }),
})

test.describe('error pages', () => {
  test('shows the built-in Error page for an Inertia Error visit', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))

    await page.goto('/admin/posts')
    await page.route('**/admin/posts/create', (route) =>
      route.request().headers()['x-inertia']
        ? route.fulfill(inertiaError('/admin/posts/create', 404, 'Not Found'))
        : route.continue(),
    )
    await page.getByRole('link', { name: 'New post' }).first().click()

    const errorPage = page.locator('[data-slot="error-page"]')
    await expect(errorPage).toBeVisible()
    await expect(errorPage).toContainText('404')
    await expect(errorPage).toContainText('Not Found')
    const back = errorPage.getByRole('link', { name: 'Back to the dashboard' })
    await expect(back).toHaveAttribute('href', /\/admin$/)
    expect(errors).toEqual([])

    await back.click()
    await expect(page).toHaveURL(/\/admin$/)
  })

  test('a failed action modal is a toast; an action answered with Error shows the page', async ({
    page,
  }) => {
    const title = uniqueTitle('Error action')
    await createPost(page, title)
    await page.goto('/admin/posts')
    await page.getByRole('searchbox', { name: 'Search', exact: true }).fill(title)
    const row = page.getByRole('row').filter({ hasText: title })
    await expect(row).toHaveCount(1)

    // The modal request (JSON) fails: a toast, not silence.
    await page.route('**/_alfakit/actions/modal**', (route) =>
      route.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"Boom"}' }),
    )
    await row.getByRole('button', { name: 'Delete', exact: true }).click()
    await expectToast(page, 'The request failed.')
    await expect(page.getByRole('dialog')).toBeHidden()
    await page.unroute('**/_alfakit/actions/modal**')

    // Running the action answers with an Inertia `Error` page.
    await page.route('**/_alfakit/actions', (route) =>
      route.request().method() === 'POST' && route.request().headers()['x-inertia']
        ? route.fulfill(inertiaError('/admin/posts', 403, 'This action is unauthorized.'))
        : route.continue(),
    )
    await row.getByRole('button', { name: 'Delete', exact: true }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(page.locator('[data-slot="error-page"]')).toContainText(
      'This action is unauthorized.',
    )
  })
})
