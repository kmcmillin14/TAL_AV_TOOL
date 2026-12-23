'use client'

import { useState, type ComponentProps } from 'react'

/** An input that shows `shown` until it is typed in. What is typed stays as typed until the box is left: a rounded
 *  or formatted figure put back on every key would drop the decimal point (1250.75 became 12,515). */
export default function TypedInput({ shown, onText, onBlur, ...rest }: Omit<ComponentProps<'input'>, 'value' | 'onChange'> & {
  shown: string
  onText: (raw: string) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <input
      {...rest} value={draft ?? shown}
      onChange={e => { setDraft(e.target.value); onText(e.target.value) }}
      onBlur={e => { setDraft(null); onBlur?.(e) }}
    />
  )
}
