import { act, fireEvent, render, screen } from '@testing-library/react'
import { ActionList } from '../src/components/actions/action-list'
import { ActionModals } from '../src/components/actions/action-modals'
import { Wrapper, actions, panel, setPageProps } from './mocks'

function tree() {
  return (
    <Wrapper>
      <ActionList
        actions={[{ type: 'Action', name: 'edit', label: 'Edit', hasModal: true, hasAction: true }]}
        context={{ token: 't', component: 'page' }}
      />
      <ActionModals />
    </Wrapper>
  )
}

describe('action modals over a page without the panel (QA beta)', () => {
  beforeEach(() => {
    act(() => actions.store.set({ modals: [], loading: null }))
  })

  afterEach(() => {
    setPageProps({ alfakit: panel })
    vi.unstubAllGlobals()
  })

  it('draws nothing instead of crashing when the action answers with an Error page', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              name: 'edit',
              heading: 'Edit post',
              width: 'md',
              submitLabel: 'Save',
              cancelLabel: 'Cancel',
              form: { components: [], state: {} },
            }),
            { status: 200 },
          ),
      ),
    )

    const view = render(tree())
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()

    // The server answered the action with `{ component: 'Error', props: { error } }`: the
    // page has no `alfakit` props while the modal is still open.
    setPageProps({ alfakit: undefined })
    view.rerender(tree())

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
