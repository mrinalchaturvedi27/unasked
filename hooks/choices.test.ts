import { expect, test } from 'claude-code/testing'

import { add, correctedBy, draftFor, fromInput, inOrder, messageKey, see, settle, unseen } from './choices'

const input = { choice: 'I left refunds out', question: 'Refunds?', why: 'Net is unclear.' }

test('a choice needs a sentence, and tolerates everything else', () => {
  expect(fromInput({ question: 'q' }, '1', 'm')).toBeUndefined()
  expect(fromInput({ choice: '   ' }, '1', 'm')).toBeUndefined()
  const odd = fromInput({ choice: 'I\n did  it', alternatives: 'no list', unsure: 'yes' }, '1', 'm')!
  expect(odd.choice).toBe('I did it')
  expect(odd.alternatives).toEqual([])
  expect(odd.unsure).toBe(false)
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
  // the quote is what counts, not the words around it
  expect(correctedBy([one], 'You chose: "I left refunds out". Instead I want them included')).toEqual(['1'])
  expect(draftFor(one, 'count every row')).toBe('You chose: "I left refunds out" Instead, I want: count every row')
  expect(messageKey('6c5486c4-9540-44ba-91d1-8a45e7102dd4')).toBe('6c5486c4-9540-44ba-91d1-')
})

test('doubted choices come first, and looking is counted once', () => {
  const a = fromInput(input, 'a', 'm')!
  const b = fromInput({ ...input, choice: 'I guessed the year', unsure: true }, 'b', 'm')!
  expect(inOrder([a, b]).map(c => c.id)).toEqual(['b', 'a'])
  expect(unseen([a, b], ['a', 'b'])).toEqual(['a', 'b'])
  expect(unseen(see([a, b], ['a']), ['a', 'b'])).toEqual(['b'])
})
