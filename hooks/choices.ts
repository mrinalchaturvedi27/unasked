import type { Choice } from '../types'

/** The most kept per chat; the engine keeps at most 100,000 characters with a conversation. */
const MAX_CHOICES = 100
const MAX_TEXT = 200

export const cut = (s: string, n: number) =>
  s.length <= n ? s : `${s.slice(0, Math.max(1, n - 1))}…`

/** A message of several blocks is drawn as several rows whose ids share this much. */
export const messageKey = (id: string) => id.slice(0, 24)

const text = (value: unknown) =>
  typeof value === 'string' ? cut(value.replace(/\s+/g, ' ').trim(), MAX_TEXT) : ''

/** A choice from what the model passed to the tool, or `undefined` if it named none. */
export const fromInput = (
  input: Record<string, unknown>,
  id: string,
  message: string,
): Choice | undefined => {
  const choice = text(input.choice)
  if (!choice) return undefined
  const others = Array.isArray(input.alternatives) ? input.alternatives : []
  return {
    id,
    message,
    choice,
    question: text(input.question),
    why: text(input.why),
    alternatives: others.map(text).filter(Boolean).slice(0, 5),
    unsure: input.unsure === true,
    status: 'open',
  }
}

/** Add one, unless this message already has the same choice. */
export const add = (list: readonly Choice[], one: Choice): Choice[] =>
  list.some(c => c.message === one.message && c.choice === one.choice)
    ? [...list]
    : [...list, one].slice(-MAX_CHOICES)

/** Settle open choices; one that has a verdict keeps it. */
export const settle = (
  list: readonly Choice[],
  ids: readonly string[],
  status: 'kept' | 'changed',
): Choice[] =>
  list.map(c => (c.status === 'open' && ids.includes(c.id) ? { ...c, status } : c))

/** A correction: complete when the person picked one of Claude's other options, else theirs to finish. */
export const draftFor = (c: Choice, want = '') => `You chose: "${c.choice}" Instead, I want: ${want}`

/** The ones Claude doubted come first; otherwise the order they were made in. */
export const inOrder = (list: readonly Choice[]): Choice[] =>
  [...list.filter(c => c.unsure), ...list.filter(c => !c.unsure)]

/** Mark as looked at; the ids that were not before. */
export const unseen = (list: readonly Choice[], ids: readonly string[]) =>
  list.filter(c => !c.seen && ids.includes(c.id)).map(c => c.id)
export const see = (list: readonly Choice[], ids: readonly string[]): Choice[] =>
  list.map(c => (ids.includes(c.id) ? { ...c, seen: true } : c))

/** The open choices a message corrects: those it still quotes, whatever was edited around the quote. */
export const correctedBy = (list: readonly Choice[], message: string) =>
  list.filter(c => c.status === 'open' && message.includes(`"${c.choice}"`)).map(c => c.id)
