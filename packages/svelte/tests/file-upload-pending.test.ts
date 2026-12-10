import { FormStore, type FileUploadSchema, type SchemaComponent } from '@alfakit/core'
import { fireEvent, render } from '@testing-library/svelte'
import { afterEach, describe, expect, it, vi } from 'vitest'
import FileUploadHarness from './FileUploadHarness.svelte'
import Wrapper from './Wrapper.svelte'

afterEach(() => {
  vi.unstubAllGlobals()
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
    const { container } = render(Wrapper, {
      props: { component: FileUploadHarness, props: { store, component } },
    })

    await fireEvent.change(container.querySelector<HTMLInputElement>('input[type="file"]')!, {
      target: { files: [new File(['manual'], 'manual.txt', { type: 'text/plain' })] },
    })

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
    const { container } = render(Wrapper, {
      props: { component: FileUploadHarness, props: { store, component } },
    })

    await fireEvent.change(container.querySelector<HTMLInputElement>('input[type="file"]')!, {
      target: { files: [new File(['manual'], 'manual.txt', { type: 'text/plain' })] },
    })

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
      const button = container.querySelector<HTMLButtonElement>('button[aria-label*="manual.txt"]')
      expect(button).not.toBeNull()

      return button!
    })
    await fireEvent.click(removeButton)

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
    const { container } = render(Wrapper, {
      props: { component: FileUploadHarness, props: { store, component: schema } },
    })
    const pick = (...files: File[]) =>
      fireEvent.change(container.querySelector<HTMLInputElement>('input[type="file"]')!, {
        target: { files },
      })

    return { store, container, pick }
  }

  const file = (name: string, size = 1) => new File(['x'.repeat(size)], name)
  const limitMessage = (container: HTMLElement) =>
    container.querySelector('[data-slot="file-upload-limit"]')

  it('leaves a file the server rejected out of the count', async () => {
    const fetchMock = stubUploads()
    const { store, container, pick } = mount(limited)

    await pick(file('page.html'))
    await vi.waitFor(() =>
      expect(container.textContent).toContain('The file field must be an image.'),
    )

    await pick(file('a.png'), file('b.png'), file('c.png'))

    await vi.waitFor(() =>
      expect(store.getValue('gallery')).toEqual(['tmp:a.png', 'tmp:b.png', 'tmp:c.png']),
    )
    expect(fetchMock).toHaveBeenCalledTimes(4)
    expect(limitMessage(container)).toBeNull()
  })

  it('leaves a file that is too large out of the count', async () => {
    const fetchMock = stubUploads()
    const { store, container, pick } = mount({ ...limited, maxSize: 0.005 } as FileUploadSchema)

    await pick(file('large.png', 100), file('a.png'), file('b.png'), file('c.png'))

    await vi.waitFor(() =>
      expect(store.getValue('gallery')).toEqual(['tmp:a.png', 'tmp:b.png', 'tmp:c.png']),
    )
    expect(container.textContent).toContain('This file is too large.')
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(limitMessage(container)).toBeNull()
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
      const { store, container, pick } = mount({
        ...limited,
        acceptedFileTypes: ['image/*'],
      } as FileUploadSchema)

      await pick(...names.map(typed))

      await vi.waitFor(() =>
        expect(store.getValue('gallery')).toEqual(['tmp:a.png', 'tmp:b.png', 'tmp:c.png']),
      )
      // The html file never left the browser, and it says why.
      expect(fetchMock).toHaveBeenCalledTimes(3)
      expect(container.textContent).toContain('This file type is not allowed.')
      expect(limitMessage(container)).toBeNull()
    },
  )

  it('says so when picked files go past the limit, until a file is removed', async () => {
    const fetchMock = stubUploads()
    const { store, container, pick } = mount(limited)

    await pick(file('a.png'), file('b.png'), file('c.png'), file('d.png'))

    await vi.waitFor(() =>
      expect(store.getValue('gallery')).toEqual(['tmp:a.png', 'tmp:b.png', 'tmp:c.png']),
    )
    expect(fetchMock).toHaveBeenCalledTimes(3)
    await vi.waitFor(() =>
      expect(limitMessage(container)?.textContent?.trim()).toBe('You can upload up to 3 files.'),
    )
    expect(limitMessage(container)?.getAttribute('role')).toBe('alert')

    await fireEvent.click(
      container.querySelector<HTMLButtonElement>('button[aria-label="Remove a.png"]')!,
    )

    await vi.waitFor(() => expect(limitMessage(container)).toBeNull())
    expect(store.getValue('gallery')).toEqual(['tmp:b.png', 'tmp:c.png'])
  })
})
