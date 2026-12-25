#!/usr/bin/env node
import { launch } from '../foldpane/index.mjs'
import { choiceItem } from './panel.mjs'

const recent = new Set()

launch({
  title: 'Unasked',
  empty: 'No choices to review',
  dismissAll: '[ Dismiss all ]',
  afterPaste: entry => ({
    ...entry,
    title: 'Draft inserted · ' + entry.title.replace(/^Draft inserted · /, ''),
    actions: entry.actions.map(action => action.dismiss
      ? { label: '[ Dismiss ]', dismiss: true }
      : { ...action, label: action.label.replace('[ Instead ]', '[ Edit again ]') }),
  }),
  server: { name: 'unasked', entry: new URL('./server.mjs', import.meta.url) },
  onEvent(event) {
    const item = choiceItem(event)
    if (!item || recent.has(item.id)) return
    recent.add(item.id)
    if (recent.size > 100) recent.delete(recent.values().next().value)
    return item
  },
}, process.argv.slice(2))
