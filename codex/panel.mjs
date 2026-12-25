import { createHash, randomUUID } from 'node:crypto'
import { draftFor, fromInput } from '../hooks/choices.ts'

export function choiceItem(event) {
  const id = event?.scope ? createHash('sha256').update(JSON.stringify([event.scope, event.choice])).digest('hex') : randomUUID()
  const c = fromInput(event, id, id)
  if (!c?.why || !c.question) return
  return {
    id,
    title: (c.unsure ? 'Not sure · ' : '') + c.choice,
    priority: c.unsure,
    details: [c.question, c.why],
    actions: [
      { label: '[ Keep ]', dismiss: true },
      ...c.alternatives.map(want => ({ label: '[ Instead ] ' + want, draft: draftFor(c, want) })),
      { label: '[ Instead ] Something else…', draft: draftFor(c) },
    ],
  }
}
