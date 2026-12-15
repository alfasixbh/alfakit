import { describe, expect, it } from 'vitest'
import { LocaleFormatter, applyMoneyEditText, moneyDisplayText, moneyEditText } from '../src'

const en = new LocaleFormatter('en', 'USD')
const de = new LocaleFormatter('de', 'EUR')

function input(value: string): HTMLInputElement {
  const element = document.createElement('input')
  element.value = value
  document.body.append(element)

  return element
}

describe('money input text', () => {
  it('keeps the currency decimals while editing, so focusing rarely changes the text', () => {
    expect(moneyEditText(en, '8.10', 2)).toBe('8.10')
    expect(moneyEditText(en, '1.00', 2)).toBe('1.00')
    expect(moneyEditText(en, 12.75, 2)).toBe('12.75')
    expect(moneyEditText(en, '1234.5', 2)).toBe('1234.50')
    expect(moneyEditText(de, '1234.5', 2)).toBe('1234,50')
    expect(moneyEditText(en, '7', 0)).toBe('7')
    expect(moneyEditText(en, null, 2)).toBe('')
    expect(moneyEditText(en, 'abc', 2)).toBe('abc')
  })

  it('groups the shown text', () => {
    expect(moneyDisplayText(en, '1234.5', 2)).toBe('1,234.50')
    expect(moneyDisplayText(de, '1234.5', 2)).toBe('1.234,50')
    expect(moneyDisplayText(en, '', 2)).toBe('')
  })
})

describe('applyMoneyEditText', () => {
  it('leaves an input alone when it already shows the edit text (selection kept)', () => {
    const element = input('8.10')
    element.setSelectionRange(0, 4)

    applyMoneyEditText(element, moneyEditText(en, '8.10', 2))

    expect(element.value).toBe('8.10')
    expect([element.selectionStart, element.selectionEnd]).toEqual([0, 4])
  })

  it('keeps a whole-value selection selecting the whole value', () => {
    const element = input('1,234.50')
    element.setSelectionRange(0, element.value.length)

    applyMoneyEditText(element, '1234.50')

    expect(element.value).toBe('1234.50')
    expect([element.selectionStart, element.selectionEnd]).toEqual([0, 7])
  })

  it('keeps the caret beside the same digit when group separators go', () => {
    const element = input('1,234.50')
    // After "1,23".
    element.setSelectionRange(4, 4)

    applyMoneyEditText(element, '1234.50')

    expect(element.selectionStart).toBe(3)
    expect(element.value.slice(0, element.selectionStart ?? 0)).toBe('123')
  })

  it('maps the caret in a comma-decimal locale', () => {
    const element = input('1.234,50')
    // After "1.234,".
    element.setSelectionRange(6, 6)

    applyMoneyEditText(element, '1234,50')

    expect(element.value.slice(0, element.selectionStart ?? 0)).toBe('1234,')
  })

  it('keeps a caret at the end at the end', () => {
    const element = input('12,345.00')
    element.setSelectionRange(9, 9)

    applyMoneyEditText(element, '12345.00')

    expect(element.selectionStart).toBe(8)
  })
})
