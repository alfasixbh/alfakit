// The browser journeys a new user goes through, then the route crawl.
import { skip } from './report.mjs'
import { log } from './util.mjs'

const PANEL = '/admin'

export async function runJourneys({ app, report, session, ids, credentials, routes }) {
    const { page } = session
    const mode = app.mode

    const step = (id, title, fn, options = {}) => {
        const hooks = session.stepHooks()
        return report.step(id, title, fn, {
            needs: ['app', 'auth'],
            ...options,
            before: hooks.before,
            after: hooks.after,
        })
    }

    // ---------------------------------------------------------------- helpers
    const open = async (path, { allow4xx = false } = {}) => {
        const response = await page.goto(path, { waitUntil: 'load' })
        if (!response) throw new Error(`GET ${path}: no response`)
        if (response.status() >= 500)
            throw new Error(`GET ${path} answered HTTP ${response.status()}`)
        if (!allow4xx && response.status() >= 400)
            throw new Error(`GET ${path} answered HTTP ${response.status()}`)
        await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {})
        return response
    }
    const see = async (locator, what, timeout = 15_000) => {
        try {
            await locator.first().waitFor({ state: 'visible', timeout })
        } catch {
            throw new Error(`Expected to see ${what} on ${page.url()}`)
        }
    }
    const absent = async (locator, what) => {
        const count = await locator.count()
        if (count > 0) throw new Error(`Expected no ${what} on ${page.url()}, found ${count}`)
    }
    const toast = (text) =>
        see(page.locator('[data-sonner-toast]').filter({ hasText: text }), `a "${text}" toast`)
    const waitUrl = async (pattern, what) => {
        try {
            await page.waitForURL(pattern, { timeout: 20_000 })
        } catch {
            throw new Error(
                `Expected the URL to match ${pattern} (${what}); still on ${page.url()}`,
            )
        }
        await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {})
    }
    const control = (name) =>
        page.getByRole('link', { name }).or(page.getByRole('button', { name }))
    const textbox = (name) => page.getByRole('textbox', { name, exact: true })
    // Replace what a field holds the way a person does: click, select all, type. Playwright's
    // `fill` doesn't replace the content of newer TipTap rich editors, which keep the old text.
    const replaceText = async (name, text) => {
        const field = textbox(name)
        await field.click()
        await page.keyboard.press('ControlOrMeta+A')
        await page.keyboard.type(text)
    }
    const dialog = () => page.getByRole('alertdialog').or(page.getByRole('dialog'))
    const breadcrumbs = async (expected) => {
        const nav = page.locator('nav[aria-label="breadcrumb" i]').first()
        await see(nav, 'the breadcrumbs')
        const text = (await nav.innerText()).replace(/\s+/g, ' ')
        const missing = expected.filter((part) => !text.includes(part))
        if (missing.length) throw new Error(`Breadcrumbs "${text}" lack: ${missing.join(', ')}`)
        return text
    }
    const rowWith = (text) => page.getByRole('row').filter({ hasText: text })
    // Text columns may be generated as a RichEditor: compare the text, not the HTML.
    const plain = (html) =>
        String(html ?? '')
            .replace(/<[^>]+>/g, '')
            .trim()
    const pathOf = () => new URL(page.url()).pathname
    const noParentPicker = async (field, label) => {
        await absent(page.locator(`[data-field="${field}"]`), `${field} field`)
        await absent(page.getByRole('combobox', { name: label }), `"${label}" select`)
        await absent(page.getByLabel(label, { exact: true }), `"${label}" field`)
    }
    const confirmDelete = async () => {
        await control(/^Delete$/)
            .first()
            .click()
        const modal = dialog().last()
        await see(modal, 'the delete confirmation')
        await modal.getByRole('button', { name: 'Delete', exact: true }).click()
    }

    const post = `${PANEL}/posts/${ids.post}`
    const comment = `${post}/comments/${ids.comment}`
    const state = {}

    // ---------------------------------------------------------------- sign in
    await step(
        'B01',
        mode === 'panel'
            ? 'Sign in at /admin/login'
            : 'Register at /register, verify the email, open /dashboard',
        async () => {
            if (mode === 'panel') {
                await open(`${PANEL}/login`)
                await page.getByLabel(/email/i).first().fill(credentials.email)
                await page
                    .getByLabel(/^password/i)
                    .first()
                    .fill(credentials.password)
                await page.getByRole('button', { name: /sign in/i }).click()
                await waitUrl(/\/admin\/?$/, 'the dashboard after signing in')
            } else {
                await open('/register')
                await page.locator('#name').fill(credentials.name)
                await page.locator('#email').fill(credentials.email)
                await page.locator('#password').fill(credentials.password)
                await page.locator('#password_confirmation').fill(credentials.password)
                await page.getByRole('button', { name: /create account/i }).click()
                await waitUrl(
                    (url) => !url.pathname.startsWith('/register'),
                    'leaving the register page',
                )
                app.php(
                    `App\\Models\\User::where('email', '${credentials.email}')->update(['email_verified_at' => now()])`,
                )
                await open('/dashboard')
                if (!pathOf().startsWith('/dashboard'))
                    throw new Error(`/dashboard redirected to ${page.url()}`)
            }
            ids.user = app.php(
                `App\\Models\\User::where('email', '${credentials.email}')->value('id')`,
            )
            return `signed in as ${credentials.email} (user ${ids.user})`
        },
        { needs: ['app'], blocks: 'auth' },
    )

    // ---------------------------------------------------------------- panel basics
    await step('B02', 'Sidebar lists Posts and Users (and no nested resources)', async () => {
        await open(`${PANEL}/posts`)
        for (const label of ['Posts', 'Users'])
            await see(
                page.getByRole('link', { name: label, exact: true }),
                `a "${label}" navigation link`,
            )
        await absent(
            page.getByRole('link', { name: 'Comments', exact: true }),
            '"Comments" navigation link',
        )
        await absent(
            page.getByRole('link', { name: 'Replies', exact: true }),
            '"Replies" navigation link',
        )
    })

    await step('B03', '/admin never 500s (and never lands on a nested resource)', async () => {
        const response = await open(PANEL)
        if (/\/(comments|replies)(\/|$)/.test(pathOf()))
            throw new Error(`/admin sent the user to a nested resource: ${page.url()}`)
        return `HTTP ${response.status()}, landed on ${pathOf()}`
    })

    // ---------------------------------------------------------------- posts CRUD
    await step('B04', 'Posts list shows the seeded posts', async () => {
        await open(`${PANEL}/posts`)
        await see(rowWith('Seeded acceptance post'), 'the seeded post row')
    })

    await step('B05', 'Create a post (New post → form → Create → view page)', async () => {
        await open(`${PANEL}/posts`)
        await control(/^New post$/)
            .first()
            .click()
        await waitUrl(/\/admin\/posts\/create$/, 'the create page')
        state.postTitle = `Acceptance post ${Date.now().toString(36)}`
        await textbox('Title').fill(state.postTitle)
        await textbox('Body').fill('Written by the acceptance harness.')
        await page.getByRole('button', { name: 'Create', exact: true }).click()
        await toast('Created')
        await waitUrl(/\/admin\/posts\/\d+(\/edit)?$/, 'the new post')
        state.postId = Number(pathOf().match(/posts\/(\d+)/)[1])
        await see(page.getByText(state.postTitle), 'the new title')
        return `created post ${state.postId}`
    })

    await step(
        'B33',
        'Browser Back from the new post to the list shows the new post without a refresh',
        async () => {
            if (!state.postId) skip('no post was created')
            // B05 went list → create → post by clicking: two Backs restore the list from history.
            // Wait for each traversal's URL rather than network idle: under load `goBack()` can
            // resolve before a same-document traversal lands, and a third Back would overshoot to
            // the entry before the list (B04 and B05 opened the same URL, which is one entry).
            const landed = []
            const popstates = await page.evaluate(() => {
                window.__accPopstates = 0
                addEventListener('popstate', () => window.__accPopstates++)
                return 0
            })
            await page.goBack()
            await page.waitForURL(/\/admin\/posts\/create$/, { timeout: 15_000 }).catch(() => {})
            landed.push(pathOf())
            await page.goBack()
            await page.waitForURL(/\/admin\/posts\/?$/, { timeout: 15_000 }).catch(() => {})
            landed.push(pathOf())
            const diagnose = async () =>
                `Backs landed on ${landed.join(' → ')}; now on ${pathOf()}; popstate events: ${await page.evaluate(() => window.__accPopstates).catch(() => popstates)}`
            if (!/\/admin\/posts\/?$/.test(pathOf())) throw new Error(await diagnose())
            try {
                await see(rowWith(state.postTitle), 'the new post in the list after Back')
            } catch (error) {
                throw new Error(`${error.message}. ${await diagnose()}`, { cause: error })
            }
        },
    )

    await step('B06', 'Edit the post (Save changes)', async () => {
        if (!state.postId) skip('no post was created')
        await open(`${PANEL}/posts/${state.postId}/edit`)
        await textbox('Title').fill(`${state.postTitle} edited`)
        await page.getByRole('button', { name: 'Save changes', exact: true }).click()
        await toast('Saved')
        const title = app.php(`App\\Models\\Post::find(${state.postId})?->title`)
        if (title !== `${state.postTitle} edited`)
            throw new Error(`The database has title "${title}"`)
    })

    await step('B07', 'Delete the post from its edit page', async () => {
        if (!state.postId) skip('no post was created')
        await open(`${PANEL}/posts/${state.postId}/edit`)
        await confirmDelete()
        await waitUrl(/\/admin\/posts\/?$/, 'the posts list after deleting')
        if (app.php(`App\\Models\\Post::whereKey(${state.postId})->exists()`))
            throw new Error('The post still exists')
    })

    // ---------------------------------------------------------------- nested: comments
    for (const [id, where, path] of [
        ['B08', 'VIEW', post],
        ['B09', 'EDIT', `${post}/edit`],
    ]) {
        await step(
            id,
            `Post ${where} page lists its comments by text, with "New comment"`,
            async () => {
                await open(path)
                await see(
                    rowWith('Seeded comment alpha'),
                    'the comment "Seeded comment alpha" in the comments list (not its ID)',
                )
                await see(rowWith('Seeded comment beta'), 'the comment "Seeded comment beta"')
                await see(
                    control(/^New comment$/),
                    'a "New comment" action (the manager must not be read-only)',
                )
            },
        )
    }

    await step('B10', 'Clicking a comment row opens the comment', async () => {
        await open(post)
        await rowWith('Seeded comment alpha')
            .first()
            .getByText('Seeded comment alpha')
            .first()
            .click()
        await waitUrl(
            new RegExp(`/admin/posts/${ids.post}/comments/${ids.comment}(/edit)?$`),
            'the comment page',
        )
        await see(page.getByText('Seeded comment alpha'), 'the comment body')
    })

    await step(
        'B11',
        '"New comment" opens the nested create page (no parent picker, breadcrumbs)',
        async () => {
            await open(post)
            await control(/^New comment$/)
                .first()
                .click()
            await waitUrl(
                new RegExp(`/admin/posts/${ids.post}/comments/create$`),
                'the nested create page',
            )
            await see(textbox('Body'), 'the Body field')
            await noParentPicker('post_id', 'Post')
            return `breadcrumbs: ${await breadcrumbs(['Posts', 'Seeded acceptance post', 'Comments'])}`
        },
    )

    await step('B12', 'Create a comment under the post', async () => {
        if (!pathOf().endsWith('/comments/create')) await open(`${post}/comments/create`)
        state.commentBody = `Acceptance comment ${Date.now().toString(36)}`
        await textbox('Body').fill(state.commentBody)
        await page.getByRole('button', { name: 'Create', exact: true }).click()
        await toast('Created')
        await waitUrl(
            new RegExp(`/admin/posts/${ids.post}/comments/\\d+(/edit)?$`),
            'the new comment',
        )
        state.commentId = Number(pathOf().match(/comments\/(\d+)/)[1])
        const parent = app.php(`App\\Models\\Comment::find(${state.commentId})?->post_id`)
        if (parent !== ids.post)
            throw new Error(`The comment belongs to post ${parent}, expected ${ids.post}`)
        return `created comment ${state.commentId}`
    })

    await step('B13', 'Edit the comment', async () => {
        if (!state.commentId) skip('no comment was created')
        await open(`${post}/comments/${state.commentId}/edit`)
        await breadcrumbs(['Posts', 'Seeded acceptance post', 'Comments'])
        await noParentPicker('post_id', 'Post')
        await replaceText('Body', `${state.commentBody} edited`)
        await page.getByRole('button', { name: 'Save changes', exact: true }).click()
        await toast('Saved')
        const body = plain(app.php(`App\\Models\\Comment::find(${state.commentId})?->body`))
        if (body !== `${state.commentBody} edited`)
            throw new Error(`The database has body "${body}"`)
    })

    await step('B14', 'Delete the comment', async () => {
        if (!state.commentId) skip('no comment was created')
        await open(`${post}/comments/${state.commentId}/edit`)
        await confirmDelete()
        await waitUrl(
            (url) => !url.pathname.endsWith(`/comments/${state.commentId}/edit`),
            'leaving the deleted comment',
        )
        if (app.php(`App\\Models\\Comment::whereKey(${state.commentId})->exists()`))
            throw new Error('The comment still exists')
        if (/\/comments\/\d+/.test(pathOf()) && pathOf().includes(String(state.commentId)))
            throw new Error(`Redirected to the deleted record ${page.url()}`)
        return `redirected to ${pathOf()}`
    })

    // ---------------------------------------------------------------- nested: replies
    await step('B15', 'Comment VIEW page lists its replies by text, with "New reply"', async () => {
        await open(comment)
        await see(rowWith('Seeded reply one'), 'the reply "Seeded reply one" (not its ID)')
        await see(control(/^New reply$/), 'a "New reply" action')
        return `breadcrumbs: ${await breadcrumbs(['Posts', 'Seeded acceptance post', 'Comments'])}`
    })

    await step('B16', 'Clicking a reply row opens the reply', async () => {
        await open(comment)
        await rowWith('Seeded reply one').first().getByText('Seeded reply one').first().click()
        await waitUrl(
            new RegExp(
                `/admin/posts/${ids.post}/comments/${ids.comment}/replies/${ids.reply}(/edit)?$`,
            ),
            'the reply page',
        )
    })

    await step(
        'B17',
        '"New reply" opens the nested create page (no parent picker, breadcrumb chain)',
        async () => {
            await open(comment)
            await control(/^New reply$/)
                .first()
                .click()
            await waitUrl(
                new RegExp(`/admin/posts/${ids.post}/comments/${ids.comment}/replies/create$`),
                'the nested reply create page',
            )
            await see(textbox('Body'), 'the Body field')
            await noParentPicker('comment_id', 'Comment')
            return `breadcrumbs: ${await breadcrumbs(['Posts', 'Seeded acceptance post', 'Comments', 'Replies'])}`
        },
    )

    await step('B18', 'Create a reply under the comment', async () => {
        if (!pathOf().endsWith('/replies/create')) await open(`${comment}/replies/create`)
        state.replyBody = `Acceptance reply ${Date.now().toString(36)}`
        await textbox('Body').fill(state.replyBody)
        await page.getByRole('button', { name: 'Create', exact: true }).click()
        await toast('Created')
        await waitUrl(new RegExp(`/replies/\\d+(/edit)?$`), 'the new reply')
        state.replyId = Number(pathOf().match(/replies\/(\d+)/)[1])
        const parent = app.php(`App\\Models\\Reply::find(${state.replyId})?->comment_id`)
        if (parent !== ids.comment)
            throw new Error(`The reply belongs to comment ${parent}, expected ${ids.comment}`)
        return `created reply ${state.replyId}`
    })

    await step('B19', 'Edit the reply; its breadcrumb shows the reply text, not HTML', async () => {
        if (!state.replyId) skip('no reply was created')
        await open(`${comment}/replies/${state.replyId}/edit`)
        await breadcrumbs(['Posts', 'Comments', 'Replies'])
        await replaceText('Body', `${state.replyBody} edited`)
        await page.getByRole('button', { name: 'Save changes', exact: true }).click()
        await toast('Saved')
        const body = plain(app.php(`App\\Models\\Reply::find(${state.replyId})?->body`))
        if (body !== `${state.replyBody} edited`) throw new Error(`The database has body "${body}"`)
        // ReplyResource is titled by its rich text body: the breadcrumb shows the text, not HTML.
        await open(`${comment}/replies/${state.replyId}/edit`)
        const trail = await breadcrumbs([`${state.replyBody} edited`])
        if (/<\/?[a-z]/i.test(trail)) throw new Error(`The breadcrumb shows HTML: "${trail}"`)
        return trail
    })

    await step('B20', 'Delete the reply', async () => {
        if (!state.replyId) skip('no reply was created')
        await open(`${comment}/replies/${state.replyId}/edit`)
        await confirmDelete()
        await waitUrl(
            (url) => !url.pathname.endsWith(`/replies/${state.replyId}/edit`),
            'leaving the deleted reply',
        )
        if (app.php(`App\\Models\\Reply::whereKey(${state.replyId})->exists()`))
            throw new Error('The reply still exists')
        return `redirected to ${pathOf()}`
    })

    // ---------------------------------------------------------------- the --soft-deletes probe
    await step(
        'B21',
        'Notes resource (generated with --soft-deletes on a model without SoftDeletes) works',
        async () => {
            await open(`${PANEL}/notes`)
            await see(rowWith('Seeded note'), 'the seeded note')
        },
    )

    // ---------------------------------------------------------------- widgets
    await step('B22', 'BlogStats widget on the panel dashboard', async () => {
        const hasDashboard = /Dashboard::class/.test(
            app.read('app/Providers/Alfakit/AdminPanelProvider.php') ?? '',
        )
        if (mode === 'starter-kit' && !hasDashboard)
            skip(
                'the starter-kit panel registers no Dashboard page (widgets go on the app /dashboard, see B23)',
            )
        await open(PANEL)
        await see(page.getByText('This month'), 'the "This month" widget heading')
        await see(page.getByText('Revenue'), 'the Revenue stat')
        await see(page.getByText('Posts', { exact: true }), 'the Posts stat')
    })

    await step('B23', 'BlogStats widget on the starter kit /dashboard', async () => {
        if (mode !== 'starter-kit') skip('starter-kit mode only')
        const file = {
            react: 'resources/js/pages/dashboard.tsx',
            vue: 'resources/js/pages/Dashboard.vue',
            svelte: 'resources/js/pages/Dashboard.svelte',
        }[app.renderer]
        const dashboard = app.read(file) ?? ''
        const installer =
            app.read('vendor/alfasix/alfakit/src/Commands/StarterKit/StarterKitInstaller.php') ?? ''
        const supported = /alfakit/i.test(dashboard) || /dashboard/i.test(installer)
        if (!supported)
            skip(
                `widgets on the starter kit dashboard are not implemented in this code (the installer never touches ${file})`,
            )
        if (!/alfakit/i.test(dashboard))
            throw new Error(
                `The installer knows about the dashboard but ${file} has no AlfaKit widgets`,
            )
        if (!dashboard.includes('alfakit:widgets'))
            throw new Error(
                `${file} has no alfakit:widgets block after alfakit:setup --mode=starter-kit`,
            )
        await open('/dashboard')
        const widgets = page.locator('[data-slot="starter-kit-widgets"]')
        await see(widgets, 'the [data-slot="starter-kit-widgets"] container on /dashboard')
        const posts = app.php('App\\Models\\Post::count()')
        await see(widgets.getByText('This month'), 'the "This month" heading inside the widgets')
        await see(
            widgets.getByText('Posts', { exact: true }),
            'the Posts stat label inside the widgets',
        )
        await see(
            widgets.getByText(String(posts), { exact: true }),
            `the Posts value ${posts} inside the widgets`,
        )
        await see(
            widgets.getByText('Revenue', { exact: true }),
            'the Revenue stat inside the widgets',
        )
        await see(
            widgets.getByText('$48,210.00'),
            'the Revenue value $48,210.00 inside the widgets',
        )
        return `posts=${posts}`
    })

    // ---------------------------------------------------------------- users resource
    await step('B24', 'Users list shows the signed-in user', async () => {
        await open(`${PANEL}/users`)
        await see(rowWith(credentials.email), `the row of ${credentials.email}`)
    })

    await step('B25', 'User view page', async () => {
        await open(`${PANEL}/users/${ids.user}`)
        await see(page.getByText(credentials.email), 'the user email')
    })

    await step('B26', 'Invite user modal opens', async () => {
        await open(`${PANEL}/users`)
        await control(/^Invite user$/)
            .first()
            .click()
        await see(dialog().filter({ hasText: 'Invite a user' }), 'the "Invite a user" modal')
        await see(
            dialog().last().getByRole('textbox', { name: /email/i }),
            'the invite email field',
        )
        await page.keyboard.press('Escape')
    })

    // ---------------------------------------------------------------- command palette
    await step('B27', 'Command palette opens with Ctrl/⌘+K', async () => {
        await open(`${PANEL}/posts`)
        await page
            .locator('body')
            .click({ position: { x: 5, y: 5 } })
            .catch(() => {})
        await page.keyboard.press('ControlOrMeta+k')
        const palette = page.getByRole('dialog')
        await see(palette, 'the command palette dialog')
        await see(
            palette
                .last()
                .getByRole('combobox')
                .or(palette.last().getByRole('searchbox'))
                .or(palette.last().locator('input')),
            'the palette search input',
        )
        await page.keyboard.press('Escape')
    })

    // ---------------------------------------------------------------- Arabic / RTL
    const route = routes.find(
        (r) => /^admin\/_alfakit\/locale$/.test(r.uri) && r.method.includes('POST'),
    )
    const switchTo = async (locale) => {
        // Requests still in flight (header and widget data) carry the old session; finishing
        // after the switch, they would write the old locale back.
        await page.waitForLoadState('networkidle').catch(() => {})
        const token = (await session.context.cookies()).find((c) => c.name === 'XSRF-TOKEN')?.value
        if (!token) throw new Error('No XSRF-TOKEN cookie')
        const response = await page.request.post(`/${route.uri}`, {
            form: { locale },
            headers: {
                'X-XSRF-TOKEN': decodeURIComponent(token),
                Referer: `${session.baseURL}${PANEL}/posts`,
                Accept: 'text/html',
            },
            maxRedirects: 0,
            failOnStatusCode: false,
        })
        if (response.status() >= 400)
            throw new Error(
                `POST /${route.uri} (locale=${locale}) answered HTTP ${response.status()}`,
            )
    }
    const direction = () =>
        page.evaluate(() => ({
            html: document.documentElement.getAttribute('dir'),
            lang: document.documentElement.getAttribute('lang'),
            content:
                document
                    .querySelector('[data-slot="content"]')
                    ?.closest('[dir]')
                    ?.getAttribute('dir') ?? null,
        }))
    await step('B28', 'Switch to Arabic: the panel renders right to left', async () => {
        if (!route)
            throw new Error('No POST admin/_alfakit/locale route (->locales() not applied?)')
        try {
            await switchTo('ar')
            await open(`${PANEL}/posts`)
            const rtl = await direction()
            // The whole document mirrors, in starter kit mode too (the kit's sidebar and
            // header included: `alfakitDocument`, the installer's `<html dir>` and `side`).
            if (rtl.html !== 'rtl' || rtl.content !== 'rtl')
                throw new Error(
                    `Expected <html dir="rtl"> and AlfaKit's content rtl after switching to Arabic, got ${JSON.stringify(rtl)}`,
                )
            // The layout must not break: no overlap, nothing scrolls sideways, and the sidebar
            // (AlfaKit's, or the kit's docked by `useAlfakitDirection()`) sits right of the
            // content (mirrored).
            const layout = await page.evaluate(() => {
                const box = (el) => {
                    if (!el) return null
                    const r = el.getBoundingClientRect()
                    return r.width > 0 && r.height > 0
                        ? { left: Math.round(r.left), right: Math.round(r.right) }
                        : null
                }
                return {
                    viewport: window.innerWidth,
                    scrollWidth: document.documentElement.scrollWidth,
                    sidebar: box(document.querySelector('[data-sidebar="sidebar"]')),
                    content: box(document.querySelector('[data-slot="content"]')),
                }
            })
            const problems = []
            if (layout.scrollWidth > layout.viewport + 1)
                problems.push(
                    `the page scrolls horizontally (${layout.scrollWidth}px > ${layout.viewport}px)`,
                )
            if (layout.sidebar && layout.content) {
                if (layout.sidebar.left < layout.content.left)
                    problems.push('the sidebar is left of the content (not mirrored)')
                if (
                    layout.sidebar.left < layout.content.right &&
                    layout.content.left < layout.sidebar.right
                )
                    problems.push('the sidebar overlaps the content')
            }
            if (
                layout.content &&
                (layout.content.left < -1 || layout.content.right > layout.viewport + 1)
            )
                problems.push('the content area is cut off by the viewport')
            if (problems.length)
                throw new Error(
                    `RTL layout is broken: ${problems.join('; ')}\n${JSON.stringify({ dir: rtl, layout })}`,
                )
            return `ar: ${JSON.stringify(rtl)} layout ${JSON.stringify(layout)}`
        } finally {
            await switchTo('en').catch((error) =>
                log(`switching back to en failed: ${error.message}`),
            )
        }
    })

    await step(
        'B29',
        "Starter kit: the app's own pages mirror in Arabic and keep the app's language",
        async () => {
            if (mode !== 'starter-kit') skip('starter-kit mode only')
            if (!route) throw new Error('No locale route')
            const sidebarSide = () =>
                page.evaluate(() => {
                    const sidebar = document.querySelector('[data-sidebar="sidebar"]')
                    const box = sidebar?.getBoundingClientRect()
                    return box && box.width > 0
                        ? box.left + box.width / 2 > window.innerWidth / 2
                            ? 'right'
                            : 'left'
                        : null
                })
            try {
                await switchTo('ar')
                await open(`${PANEL}/posts`)
                // Client-side (Inertia) navigation to the app's own dashboard, as a user clicks it.
                await page.getByRole('link', { name: 'Dashboard', exact: true }).first().click()
                await waitUrl(/\/dashboard$/, 'the app dashboard')
                // The URL changes before the visit's navigate event puts the page's lang on.
                await page
                    .waitForFunction(() => document.documentElement.lang !== 'ar', null, {
                        timeout: 10_000,
                    })
                    .catch(() => {})
                const dir = await direction()
                const side = await sidebarSide()
                // The page is right to left (the kit's sidebar docks on the right); its text is
                // the app's own, so `lang` stays the app's.
                if (dir.html !== 'rtl' || dir.lang === 'ar' || side !== 'right')
                    throw new Error(
                        `Expected the app's /dashboard right to left with its own lang and the sidebar on the right in Arabic, got ${JSON.stringify({ ...dir, side })}`,
                    )
                // A full page load renders the root view's <html dir> (no left-to-right flash).
                const response = await page.request.get('/dashboard')
                const html = await response.text()
                if (!/<html[^>]*\sdir="rtl"/.test(html))
                    throw new Error(
                        `The root view does not render <html dir="rtl"> in Arabic: ${html.match(/<html[^>]*>/)?.[0]}`,
                    )
                await switchTo('en')
                await open('/dashboard')
                const ltr = await direction()
                const ltrSide = await sidebarSide()
                if (ltr.html !== 'ltr' || ltrSide !== 'left')
                    throw new Error(
                        `Expected the app's /dashboard left to right again in English, got ${JSON.stringify({ ...ltr, side: ltrSide })}`,
                    )
                return JSON.stringify({ ar: { ...dir, side }, en: { ...ltr, side: ltrSide } })
            } finally {
                await switchTo('en').catch((error) =>
                    log(`switching back to en failed: ${error.message}`),
                )
            }
        },
    )

    await step(
        'B32',
        "Starter kit: the header's <AlfakitLanguageSwitcher /> switches AlfaKit's language",
        async () => {
            if (mode !== 'starter-kit') skip('starter-kit mode only')
            const switcher = page.locator('[data-slot="starter-kit-language-switcher"] button')
            // The page re-renders in the new language after the POST and its reload: wait
            // for AlfaKit's content root to carry it (poll, don't sleep).
            const contentDir = (dir) =>
                page
                    .waitForFunction(
                        (expected) =>
                            document
                                .querySelector('[data-slot="content"]')
                                ?.closest('[dir]')
                                ?.getAttribute('dir') === expected,
                        dir,
                        { timeout: 15_000 },
                    )
                    .catch(() => {})
            const pick = async (name) => {
                // The menu loads with the header components' panel data.
                await page.waitForLoadState('networkidle').catch(() => {})
                // One click: right after a switch the first paint's button is still there, and
                // the menu opens once loaded (a lost click is the bug this guards).
                await switcher.first().click()
                const item = page.getByRole('menuitemradio', { name })
                await see(item, `the "${name}" language`)
                const posted = page.waitForResponse(
                    (r) => r.url().includes('/_alfakit/locale') && r.request().method() === 'POST',
                )
                await item.first().click()
                await posted
                await page.waitForLoadState('networkidle').catch(() => {})
            }
            try {
                await open('/dashboard')
                await see(switcher.first(), 'the language switcher in the app header')
                await open(`${PANEL}/posts`)
                const before = await direction()
                await pick('العربية')
                await contentDir('rtl')
                const rtl = await direction()
                if (rtl.content !== 'rtl' || rtl.html !== 'rtl')
                    throw new Error(
                        `Expected AlfaKit's content and <html dir> rtl after picking Arabic in the header, got ${JSON.stringify({ before, rtl })}`,
                    )
                await pick('English')
                await contentDir('ltr')
                const ltr = await direction()
                if (ltr.content !== 'ltr' || ltr.html !== 'ltr')
                    throw new Error(
                        `Expected ltr after picking English, got ${JSON.stringify(ltr)}`,
                    )
                return `ar ${JSON.stringify(rtl)}, en ${JSON.stringify(ltr)}`
            } finally {
                if (route)
                    await switchTo('en').catch((error) =>
                        log(`switching back to en failed: ${error.message}`),
                    )
            }
        },
    )

    // ---------------------------------------------------------------- tables
    await step(
        'B30',
        'Posts table: the bulk "Delete" asks for confirmation; Cancel keeps the posts',
        async () => {
            const count = () => app.php('App\\Models\\Post::count()')
            const before = count()
            await open(`${PANEL}/posts`)
            const rows = page.locator('[data-slot="table-body"] [data-slot="table-row"]')
            await see(rows, 'the posts rows')
            await rows.nth(0).getByRole('checkbox').click()
            await rows.nth(1).getByRole('checkbox').click()
            const bar = page
                .getByRole('button', { name: 'Deselect all', exact: true })
                .locator('xpath=..')
            await see(bar, 'the selection bar')
            await bar.getByRole('button', { name: /^Delete$/ }).click()
            const modal = dialog().filter({ hasText: 'Delete selected records' })
            await see(modal, 'the "Delete selected records" confirmation')
            await modal.getByRole('button', { name: 'Cancel', exact: true }).first().click()
            await modal.first().waitFor({ state: 'hidden', timeout: 10_000 })
            const after = count()
            if (after !== before) throw new Error(`Cancel changed the posts: ${before} -> ${after}`)
            return `confirmation opened for 2 selected posts, Cancel kept ${after}`
        },
    )

    await step(
        'B31',
        "The app's stylesheet has the table classes defined in @alfakit/core",
        async () => {
            await open(`${PANEL}/posts`)
            const hrefs = await page
                .locator('link[rel="stylesheet"]')
                .evaluateAll((links) => links.map((link) => link.href))
            let css = ''
            for (const href of hrefs) css += await (await page.request.get(href)).text()
            // stackedOnMobile() rows and filtersFormWidth() come from core's class lists.
            const missing = ['max-md\\:flex-col', 'sm\\:w-lg'].filter((c) => !css.includes(c))
            if (missing.length)
                throw new Error(
                    `${missing.join(', ')} missing from ${hrefs.length} stylesheet(s): the renderer's styles.css doesn't scan @alfakit/core`,
                )
            return `${hrefs.length} stylesheet(s) include them`
        },
    )
}

/** Requests every GET route of the panel (signed in) and fails on any 5xx. */
export async function crawl({ app, session, routes, ids }) {
    const byResource = {
        posts: ids.post,
        comments: ids.comment,
        replies: ids.reply,
        users: ids.user,
        notes: ids.note,
    }
    const byName = {
        post: ids.post,
        comment: ids.comment,
        reply: ids.reply,
        user: ids.user,
        note: ids.note,
    }
    const results = { ok: [], client: [], server: [], skipped: [], headers: [] }

    const candidates = routes.filter(
        (r) =>
            r.method.includes('GET') &&
            (r.uri === 'admin' ||
                r.uri.startsWith('admin/') ||
                (app.mode === 'starter-kit' && r.uri === 'dashboard')) &&
            !/logout|impersonat/i.test(`${r.uri} ${r.name ?? ''}`),
    )

    for (const route of candidates) {
        const segments = route.uri.split('/')
        let unresolved = null
        const filled = []
        for (let i = 0; i < segments.length; i++) {
            const match = segments[i].match(/^\{(\w+)(\?)?\}$/)
            if (!match) {
                filled.push(segments[i])
                continue
            }
            const [, name, optional] = match
            const value = name === 'record' ? byResource[segments[i - 1]] : byName[name]
            if (value != null) filled.push(String(value))
            else if (optional) continue
            else unresolved = name
        }
        if (unresolved) {
            results.skipped.push(`${route.uri} (no value for {${unresolved}})`)
            continue
        }
        const path = `/${filled.join('/')}`
        let response
        let via = 'request'
        try {
            response = await session.page.request.get(path, {
                failOnStatusCode: false,
                maxRedirects: 5,
                timeout: 30_000,
            })
        } catch (error) {
            if (!/Header overflow/i.test(error.message)) {
                results.server.push(`ERR GET ${path}: ${error.message.split('\n')[0]}`)
                continue
            }
            // Node's HTTP parser (16 KB) refuses the response headers; a browser accepts
            // them. Measure them there and report the size separately (C02).
            via = 'browser (headers too large for Node)'
            const probe = await session.context.newPage()
            try {
                const navigation = await probe.goto(path, { waitUntil: 'commit', timeout: 30_000 })
                if (!navigation) throw new Error('no response', { cause: error })
                // Read everything before the probe page closes.
                const [status, headers, text] = [
                    navigation.status(),
                    await navigation.headersArray(),
                    navigation.status() >= 500 ? await navigation.text().catch(() => '') : '',
                ]
                response = {
                    status: () => status,
                    headersArray: async () => headers,
                    text: async () => text,
                }
            } finally {
                await probe.close().catch(() => {})
            }
        }
        const headers = await response.headersArray()
        const bytes = headers.reduce(
            (sum, { name, value }) => sum + name.length + value.length + 4,
            0,
        )
        // Listed from 4 KB (nginx's default buffer is one memory page, 4 or 8 KB); C02 fails above 8 KB.
        if (bytes > 4096) {
            const link = headers
                .filter((h) => h.name.toLowerCase() === 'link')
                .reduce((sum, h) => sum + h.value.length, 0)
            results.headers.push({ path, bytes, link })
        }
        const line = `${response.status()} GET ${path}  [${route.name ?? route.uri}]${via === 'request' ? '' : ` via ${via}`}`
        if (response.status() >= 500) {
            const body = (await response.text().catch(() => '')).replace(/\s+/g, ' ')
            const message =
                body.match(/"message":"([^"]{0,300})/)?.[1] ??
                body.match(/<title>([^<]{0,200})/)?.[1] ??
                ''
            results.server.push(`${line}${message ? ` — ${message}` : ''}`)
        } else if (response.status() >= 400) results.client.push(line)
        else results.ok.push(line)
    }
    return results
}
