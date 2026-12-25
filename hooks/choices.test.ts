import { expect, test } from 'claude-code/testing'

import { add, correctedBy, draftFor, fromInput, messageKey, settle } from './choices'

const input = { choice: 'I left refunds out', question: 'Refunds?', why: 'Net is unclear.' }

test('a choice needs a sentence, and tolerates everything else', () => {
  expect(fromInput({ question: 'q' }, '1', 'm')).toBeUndefined()
  expect(fromInput({ choice: '   ' }, '1', 'm')).toBeUndefined()
  const odd = fromInput({ choice: 'I\n did  it', alternatives: 'no list', affects_results: 'yes' }, '1', 'm')!
  expect(odd.choice).toBe('I did it')
  expect(odd.alternatives).toEqual([])
  expect(odd.affectsResults).toBe(false)
  expect(fromInput({ choice: 'x'.repeat(900) }, '1', 'm')!.choice.length).toBe(200)
})

test('the same choice for the same message is kept once, and the list is bounded', () => {
  const one = fromInput(input, '1', 'm')!
  expect(add([one], { ...one, id: '2' }).length).toBe(1)
  expect(add([one], { ...one, id: '2', message: 'other' }).length).toBe(2)
  let list = [one]
  for (let i = 0; i < 150; i++) list = add(list, { ...one, id: `n${i}`, choice: `I chose ${i}` })
  expect(list.length).toBe(100)
  expect(list.at(-1)!.choice).toBe('I chose 149')
})

test('a verdict stands, and only a quoted correction settles a choice', () => {
  const one = fromInput(input, '1', 'm')!
  const kept = settle([one], ['1'], 'kept')
  expect(kept[0]!.status).toBe('kept')
  expect(settle(kept, ['1'], 'changed')[0]!.status).toBe('kept')
  expect(correctedBy([one], `${draftFor(one)}include them`)).toEqual(['1'])
  expect(correctedBy([one], 'please include refunds')).toEqual([])
  expect(messageKey('6c5486c4-9540-44ba-91d1-8a45e7102dd4')).toBe('6c5486c4-9540-44ba-91d1-')
})
