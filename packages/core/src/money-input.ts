import type { LocaleFormatter } from './i18n'

/** The parts of the formatter the money input needs. */
type NumberFormatter = Pick<LocaleFormatter, 'number'>

function amountOf(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null

  const amount = Number(value)

  return Number.isNaN(amount) ? null : amount
}

/**
 * What a money input shows while it is not focused: the amount in the user's locale with the
 * currency's decimals and grouping ("1,234.50"). A value that isn't a number is shown as is.
 */
export function moneyDisplayText(
  format: NumberFormatter,
  value: unknown,
  decimals: number,
): string {
  const amount = amountOf(value)

  if (amount === null) return value === null || value === undefined ? '' : String(value)

  return format.number(amount, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

/**
 * What a money input holds while it is focused: the same digits without grouping, keeping the
 * currency's decimals ("1234.50", never "1234.5"), so for most amounts focusing changes nothing.
 */
export function moneyEditText(format: NumberFormatter, value: unknown, decimals: number): string {
  const amount = amountOf(value)

  if (amount === null) return value === null || value === undefined ? '' : String(value)

  return format.number(amount, {
    useGrouping: false,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

/**
 * Where `position` in the shown text falls in the edit text. The edit text is the shown text
 * without group separators, so the caret keeps its place by counting the characters before it
 * that the edit text also has (digits, the sign, the decimal separator).
 */
function mapPosition(from: string, to: string, position: number): number {
  let kept = 0

  for (let index = 0; index < position && index < from.length; index++) {
    if (to.includes(from[index] ?? '')) kept++
  }

  return Math.min(kept, to.length)
}

/**
 * Put the edit text into a focused money input without losing what the user was doing: the
 * text is written on the element itself, inside the focus handler, so the framework's render
 * that follows has nothing left to change. A selection covering the whole value (Tab, a
 * `select()` right after focusing) stays a selection of the whole value, and a caret keeps its
 * place among the digits. Nothing happens when the text is already the edit text.
 */
export function applyMoneyEditText(input: HTMLInputElement, text: string): void {
  const current = input.value

  if (current === text) return

  const start = input.selectionStart ?? current.length
  const end = input.selectionEnd ?? current.length
  const wholeValue = current.length > 0 && start === 0 && end === current.length

  input.value = text

  if (wholeValue) {
    input.setSelectionRange(0, text.length)

    return
  }

  input.setSelectionRange(mapPosition(current, text, start), mapPosition(current, text, end))
}
