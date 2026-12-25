// Model output is data. Actions are restricted to local dismissal or a
// single editable line. Never interpret terminal escapes in labels or drafts.
export const clean = text => text.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ')

function line(value, max = 512) {
  if (typeof value !== 'string' || !value.trim() || value.length > max)
    throw new TypeError('Expected nonempty text up to ' + max + ' characters')
  return clean(value)
}

export function item(input) {
  const { id, title, details = [], actions, priority = false } = input
  if (!Array.isArray(actions) || !actions.length || actions.length > 12)
    throw new TypeError('Expected 1 to 12 actions')
  if (!Array.isArray(details) || details.length > 8) throw new TypeError('Expected up to 8 details')
  return {
    id: line(id), title: line(title), details: details.map(s => line(s)), priority: priority === true,
    actions: actions.map(action => {
      const label = line(action.label)
      if (action.dismiss === true && action.draft === undefined) return { label, dismiss: true }
      if (action.dismiss === undefined) return { label, draft: line(action.draft, 4096) }
      throw new TypeError('Choose draft or dismiss')
    }),
  }
}

export function upsert(items, next) {
  const entry = item(next)
  return [...items.filter(x => x.id !== entry.id), entry].slice(-100)
}
