import test from 'node:test'
import assert from 'node:assert/strict'
import { item, upsert } from '../src/items.mjs'
import { sendEvent } from 'foldpane'

const entry = { id: 'a', title: 'Entry', actions: [{ label: 'Prepare', draft: 'A draft' }] }

test('replace by id and bound the history', () => {
  const changed = upsert([entry], { ...entry, title: 'Changed' })
  assert.deepEqual(changed.map(i => i.title), ['Changed'])
  let rows = []
  for (let i = 0; i < 101; i++) rows = upsert(rows, { ...entry, id: String(i) })
  assert.equal(rows.length, 100)
  assert.equal(rows[0].id, '1')
})

test('remove terminal controls, line breaks and paste terminators', () => {
  const hostile = 'a\x1b[201~\r\n\x00\x9b\u2028\u202e'
  const safe = item({ ...entry, title: hostile, details: [hostile], actions: [{ label: hostile, draft: hostile }] })
  for (const s of [safe.title, ...safe.details, safe.actions[0].label, safe.actions[0].draft])
    assert.doesNotMatch(s, /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u)
})

test('reject ambiguous actions and oversized events', () => {
  for (const action of [{}, { draft: 'x', dismiss: true }, { command: 'unexpected' }])
    assert.throws(() => item({ ...entry, actions: [{ label: 'Bad', ...action }] }))
  assert.throws(() => sendEvent('/tmp/unused', '😀'.repeat(5000)), RangeError)
  assert.doesNotThrow(() => sendEvent(undefined, {}))
})
