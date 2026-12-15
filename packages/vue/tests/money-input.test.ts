import { FormStore, type SchemaComponent } from '@alfakit/core'
import { defineComponent, h, nextTick } from 'vue'
import { provideForm } from '../src/components/form/form-context'
import SchemaRenderer from '../src/components/schema/SchemaRenderer.vue'
import { mountWithAlfakit } from './mocks'

const money = {
  type: 'MoneyInput',
  key: 'price',
  name: 'price',
  statePath: 'price',
  label: 'Price',
  currency: 'USD',
  decimals: 2,
} as SchemaComponent

function renderMoney(price: unknown) {
  const store = new FormStore(
    { components: [money], state: { price } },
    { token: 't', component: 'form' },
  )
  const Form = defineComponent({
    setup() {
      provideForm(store)

      return () => h(SchemaRenderer, { components: store.state.components })
    },
  })
  const wrapper = mountWithAlfakit(() => h(Form))

  return { store, input: wrapper.find('input#alfakit-price').element as HTMLInputElement }
}

const fireEvent = {
  input: (input: HTMLInputElement) => input.dispatchEvent(new Event('input', { bubbles: true })),
  blur: (input: HTMLInputElement) => input.dispatchEvent(new FocusEvent('blur')),
}

/** Type over the current selection, as the browser does. */
function type(input: HTMLInputElement, text: string) {
  input.setRangeText(text, input.selectionStart ?? 0, input.selectionEnd ?? 0, 'end')
  fireEvent.input(input)
}

const flush = async () => {
  await nextTick()
  await nextTick()
}

describe('MoneyInput editing (QA beta)', () => {
  it('keeps a select-all made right after focusing (Tab, fill), so typing replaces the value', async () => {
    const { store, input } = renderMoney('8.10')

    input.focus()
    input.select()
    await flush()

    expect(input.value).toBe('8.10')
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 4])

    type(input, '3.10')
    fireEvent.blur(input)
    await flush()

    expect(store.getValue('price')).toBe('3.10')
  })

  it('replaces 1.00 with what fill() types', async () => {
    const { store, input } = renderMoney('1.00')

    input.focus()
    input.select()
    await flush()
    type(input, '2.75')
    fireEvent.blur(input)
    await flush()

    expect(store.getValue('price')).toBe('2.75')
  })

  it('keeps a caret at the end, so Backspace clears the amount before typing', async () => {
    const { store, input } = renderMoney('12.75')

    input.setSelectionRange(5, 5)
    input.focus()
    await flush()

    expect(input.selectionStart).toBe(5)

    for (let index = 0; index < 6; index++) {
      const at = input.selectionStart ?? 0
      if (at > 0) input.setRangeText('', at - 1, at, 'end')
      fireEvent.input(input)
    }

    type(input, '7.50')
    fireEvent.blur(input)
    await flush()

    expect(store.getValue('price')).toBe('7.50')
  })

  it('drops grouping on focus and keeps the whole-value selection', async () => {
    const { store, input } = renderMoney('1234.5')

    expect(input.value).toBe('1,234.50')

    input.setSelectionRange(0, input.value.length)
    input.focus()
    await flush()

    expect(input.value).toBe('1234.50')
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 7])

    type(input, '99')
    fireEvent.blur(input)
    await flush()
    await flush()

    expect(store.getValue('price')).toBe('99.00')
    expect(input.value).toBe('99.00')
  })

  it('creates an amount from empty and formats it on blur', async () => {
    const { store, input } = renderMoney(null)

    input.focus()
    await flush()
    type(input, '1234.5')
    fireEvent.blur(input)
    await flush()
    await flush()

    expect(store.getValue('price')).toBe('1234.50')
    expect(input.value).toBe('1,234.50')
  })
})
