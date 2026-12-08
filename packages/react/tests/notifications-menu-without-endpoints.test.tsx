import { render } from '@testing-library/react'
import { NotificationsMenu } from '../src/components/notifications/notifications-menu'
import { Wrapper, panel, setPageProps } from './mocks'

describe('the notifications menu of a panel without notification endpoints', () => {
  afterEach(() => setPageProps({ alfakit: panel }))

  it('renders nothing, without re-rendering forever', () => {
    // A panel may send only the endpoints it serves (`endpoints` is partial): a server
    // without database notifications leaves those three out.
    setPageProps({
      alfakit: { ...panel, endpoints: { action: '/a', modal: '/m', logout: '/logout' } },
    })

    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})

    const { container } = render(
      <Wrapper>
        <NotificationsMenu />
      </Wrapper>,
    )

    expect(container).toBeEmptyDOMElement()
    expect(errors.mock.calls.map((call) => String(call[0]))).not.toContainEqual(
      expect.stringMatching(/getSnapshot should be cached|Maximum update depth/),
    )

    errors.mockRestore()
  })
})
