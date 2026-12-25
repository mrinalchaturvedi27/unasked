// Checked by `npm run types`, never run.
import { launch, sendEvent, type PanelItem } from 'foldpane'

const item: PanelItem = {
  id: 'a',
  title: 'Entry',
  actions: [{ label: 'Prepare', draft: 'A draft' }, { label: 'Done', dismiss: true }],
}

launch({ title: 'Panel', command: 'claude', items: () => [item], onEvent: () => undefined }, ['resume'])
sendEvent(undefined, { any: 'json' })

// @ts-expect-error an action is a draft or a dismissal, never both
item.actions.push({ label: 'Both', draft: 'x', dismiss: true })
// @ts-expect-error an action must do something
item.actions.push({ label: 'Neither' })
// @ts-expect-error a panel needs a title
launch({ items: () => [item] })
