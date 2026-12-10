import type { FileUploadSchema, SchemaComponent } from '@alfakit/core'
import { FormStore } from '@alfakit/core'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import FileUploadField from '../src/components/fields/FileUploadField.vue'
import { provideForm } from '../src/components/form/form-context'
import { mountWithAlfakit } from './mocks'

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

const component = {
  type: 'FileUpload',
  key: 'manual',
  name: 'manual',
  statePath: 'manual',
  label: 'Manual',
  multiple: false,
  deletable: true,
  panelLayout: 'compact',
  files: [],
} as unknown as FileUploadSchema

describe('FileUpload while uploading', () => {
  it('holds a submit back until the upload completes, then sends its key', async () => {
    let finish: (() => void) | undefined
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          finish = () =>
            resolve(
              new Response(JSON.stringify({ key: 'tmp:manual', name: 'manual.txt', size: 6 }), {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
              }),
            )
        }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const store = new FormStore(
      { components: [component as SchemaComponent], state: { manual: null } },
      { token: 't', component: 'form' },
    )
    const Form = defineComponent({
      setup() {
        provideForm(store)

        return () => h(FileUploadField, { component })
      },
    })
    mountWithAlfakit(() => h(Form), { attachTo: document.body })

    const input = document.querySelector<HTMLInputElement>('input[type="file"]')!
    Object.defineProperty(input, 'files', {
      value: [new File(['manual'], 'manual.txt', { type: 'text/plain' })],
      configurable: true,
    })
    input.dispatchEvent(new Event('change'))

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect(store.hasPendingUploads).toBe(true)

    // Save is clicked while the file is still uploading: it waits instead of dropping it.
    const submitted: unknown[] = []
    store.whenSettled(() => submitted.push(store.getValue('manual')))
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(submitted).toEqual([])

    finish?.()

    await vi.waitFor(() => expect(submitted).toEqual(['tmp:manual']))
    expect(store.hasPendingUploads).toBe(false)
  })

  it('stops a submit when the upload fails, until the file is removed', async () => {
    let fail: (() => void) | undefined
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          fail = () =>
            resolve(
              new Response(
                JSON.stringify({ message: 'Maximum execution time of 30 seconds exceeded' }),
                { status: 500, headers: { 'Content-Type': 'application/json' } },
              ),
            )
        }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const store = new FormStore(
      { components: [component as SchemaComponent], state: { manual: null } },
      { token: 't', component: 'form' },
    )
    const Form = defineComponent({
      setup() {
        provideForm(store)

        return () => h(FileUploadField, { component })
      },
    })
    mountWithAlfakit(() => h(Form), { attachTo: document.body })

    const input = document.querySelector<HTMLInputElement>('input[type="file"]')!
    Object.defineProperty(input, 'files', {
      value: [new File(['manual'], 'manual.txt', { type: 'text/plain' })],
      configurable: true,
    })
    input.dispatchEvent(new Event('change'))

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))

    // Save is clicked while the file uploads, and the upload then fails.
    const submitted: unknown[] = []
    let blocked = 0
    store.whenSettled(
      () => submitted.push(store.getValue('manual')),
      () => blocked++,
    )
    fail?.()

    // The form isn't saved without the file: the field says why.
    await vi.waitFor(() => expect(blocked).toBe(1))
    expect(submitted).toEqual([])
    expect(store.getError('manual')).toMatch(/upload it again/)

    const removeButton = await vi.waitFor(() => {
      const button = document.querySelector<HTMLButtonElement>('button[aria-label*="manual.txt"]')
      expect(button).not.toBeNull()

      return button!
    })
    removeButton.click()

    // Once the failed file is removed, saving goes ahead without it.
    store.whenSettled(() => submitted.push(store.getValue('manual')))
    expect(submitted).toEqual([null])
  })
})

describe('FileUpload with maxFiles', () => {
  const limited = {
    ...component,
    key: 'gallery',
    name: 'gallery',
    statePath: 'gallery',
    label: 'Gallery',
    multiple: true,
    maxFiles: 3,
  } as unknown as FileUploadSchema

  /** The upload endpoint: `.html` files fail validation, others come back as `tmp:<name>`. */
  const stubUploads = () => {
    const fetchMock = vi.fn((_url: unknown, init?: RequestInit) => {
      const file = (init?.body as FormData).get('file') as File
      const rejected = file.name.endsWith('.html')
      const body = rejected
        ? { message: 'Invalid', errors: { file: ['The file field must be an image.'] } }
        : { key: `tmp:${file.name}`, name: file.name, size: file.size }

      return Promise.resolve(
        new Response(JSON.stringify(body), {
          status: rejected ? 422 : 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
    })
    vi.stubGlobal('fetch', fetchMock)

    return fetchMock
  }

  const mount = (schema: FileUploadSchema) => {
    const store = new FormStore(
      { components: [schema as SchemaComponent], state: { gallery: [] } },
      { token: 't', component: 'form' },
    )
    const Form = defineComponent({
      setup() {
        provideForm(store)

        return () => h(FileUploadField, { component: schema })
      },
    })
    mountWithAlfakit(() => h(Form), { attachTo: document.body })
    const pick = (...files: File[]) => {
      const input = document.querySelector<HTMLInputElement>('input[type="file"]')!
      Object.defineProperty(input, 'files', { value: files, configurable: true })
      input.dispatchEvent(new Event('change'))
    }

    return { store, pick }
  }

  const file = (name: string, size = 1) => new File(['x'.repeat(size)], name)
  const limitMessage = () => document.querySelector('[data-slot="file-upload-limit"]')

  it('leaves a file the server rejected out of the count', async () => {
    const fetchMock = stubUploads()
    const { store, pick } = mount(limited)

    pick(file('page.html'))
    await vi.waitFor(() =>
      expect(document.body.textContent).toContain('The file field must be an image.'),
    )

    pick(file('a.png'), file('b.png'), file('c.png'))

    await vi.waitFor(() =>
      expect(store.getValue('gallery')).toEqual(['tmp:a.png', 'tmp:b.png', 'tmp:c.png']),
    )
    expect(fetchMock).toHaveBeenCalledTimes(4)
    expect(limitMessage()).toBeNull()
  })

  it('leaves a file that is too large out of the count', async () => {
    const fetchMock = stubUploads()
    const { store, pick } = mount({ ...limited, maxSize: 0.005 } as FileUploadSchema)

    pick(file('large.png', 100), file('a.png'), file('b.png'), file('c.png'))

    await vi.waitFor(() =>
      expect(store.getValue('gallery')).toEqual(['tmp:a.png', 'tmp:b.png', 'tmp:c.png']),
    )
    expect(document.body.textContent).toContain('This file is too large.')
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(limitMessage()).toBeNull()
  })

  it.each([
    ['first', ['page.html', 'a.png', 'b.png', 'c.png']],
    ['in the middle', ['a.png', 'b.png', 'page.html', 'c.png']],
    ['last', ['a.png', 'b.png', 'c.png', 'page.html']],
  ])(
    'leaves a file of a type the field does not accept out of the count (%s in a batch)',
    async (_order, names) => {
      const fetchMock = stubUploads()
      const typed = (name: string) =>
        new File(['x'], name, { type: name.endsWith('.html') ? 'text/html' : 'image/png' })
      const { store, pick } = mount({
        ...limited,
        acceptedFileTypes: ['image/*'],
      } as FileUploadSchema)

      pick(...names.map(typed))

      await vi.waitFor(() =>
        expect(store.getValue('gallery')).toEqual(['tmp:a.png', 'tmp:b.png', 'tmp:c.png']),
      )
      // The html file never left the browser, and it says why.
      expect(fetchMock).toHaveBeenCalledTimes(3)
      expect(document.body.textContent).toContain('This file type is not allowed.')
      expect(limitMessage()).toBeNull()
    },
  )

  it('says so when picked files go past the limit, until a file is removed', async () => {
    const fetchMock = stubUploads()
    const { store, pick } = mount(limited)

    pick(file('a.png'), file('b.png'), file('c.png'), file('d.png'))

    await vi.waitFor(() =>
      expect(store.getValue('gallery')).toEqual(['tmp:a.png', 'tmp:b.png', 'tmp:c.png']),
    )
    expect(fetchMock).toHaveBeenCalledTimes(3)
    await vi.waitFor(() =>
      expect(limitMessage()?.textContent?.trim()).toBe('You can upload up to 3 files.'),
    )
    expect(limitMessage()?.getAttribute('role')).toBe('alert')

    document.querySelector<HTMLButtonElement>('button[aria-label="Remove a.png"]')!.click()

    await vi.waitFor(() => expect(limitMessage()).toBeNull())
    expect(store.getValue('gallery')).toEqual(['tmp:b.png', 'tmp:c.png'])
  })
})
