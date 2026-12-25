import { expect, mock, test } from 'claude-code/testing'

const FIRST = '6c5486c4-9540-44ba-91d1-8a45e7102dd4'
const SECOND = '11111111-2222-4333-8444-555555555555'

/** Stands for the engine beneath the add-on. */
const engine = (on: any) => {
  const drafts: string[] = []
  mock.store(on)
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('tool.register', (_: any, e: any) => ({ value: { tool: `mcp__unasked__${e.name}` } }))
  on('command.register', (_: any, e: any) => ({ value: { command: e.name } }))
  on('prompt.submit', (_: any, e: any) => ({ text: e.text }))
  on('prompt.read', () => ({ value: { text: '', cursor: 0 } }))
  on('prompt.fill', (_: any, e: any) => {
    drafts.push(e.text)
    return { isFilled: true, text: e.text, cursor: e.text.length }
  })
  on('prompt.compose', () => ({ sections: [{ id: 'intro', text: 'engine', scope: 'shared' }] }))
  on('ui.render', ($: any, e: any) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine row</Text>
  })
  return drafts
}

const say = ($: any, uuid: string, more: object = {}) =>
  $.session.append({
    message: { type: 'user', role: 'user', content: [{ type: 'text', text: 'do it' }] },
    door: 'prompt',
    origin: { kind: 'composer' },
    uuid,
    ...more,
  })

const log = ($: any, id: string, choice: string, unsure = false) =>
  $.tool.call({
    tool: 'mcp__unasked__log_choice',
    tool_use_id: id,
    choice,
    question: `Question ${id}?`,
    why: `reason ${id}`,
    alternatives: ['other'],
    unsure,
  })

const band = {
  plugin: 'unasked',
  component: 'AbovePrompt',
  requestId: 'band',
  surface: 'terminal',
  props: { hasSurvey: false, isCollapsed: false, isWorking: true, maxRows: 10, bodyColumns: 100, scroll: { offset: 0, bodyRows: 9 }, view: {} },
} as any
const row = (requestId: string) =>
  ({ plugin: 'unasked', component: 'UserMessage', requestId, surface: 'terminal', props: { text: 'do it', origin: { kind: 'composer' }, isExpanded: false } }) as any

const report = async ($: any) => (await $.command.run({ command: 'unasked', args: '' })).text
const start = ($: any) => $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

test('a logged choice shows above the box, opens to its reason, and goes once kept', async ($, on) => {
  engine(on)
  await start($)
  await say($, FIRST)
  const ui = await $.ui.mount(band)
  expect(await ui.find({ key: 'now' })).toBeUndefined()

  await log($, 'a', 'I left refunds out')
  await log($, 'b', 'I grouped by month')
  expect((await ui.find({ key: 'now' }))?.text).toMatch(/I made 2 choices without asking you · I left refunds out/)

  await ui.press({ key: 'now' })
  await ui.press({ key: 'now:a' })
  expect(await ui.find({ type: 'Text', text: /Why: reason a/ })).toBeDefined()
  expect(await ui.find({ key: 'want0:now:a' })).toBeDefined()
  await ui.press({ key: 'keep:now:a' })
  expect((await ui.find({ key: 'now' }))?.text).toMatch(/I made 1 choice without/)
  await ui.press({ key: 'keep:now:b' })
  expect(await ui.find({ key: 'now' })).toBeUndefined()
  expect(await report($)).toMatch(/All chats: 2 logged, 2 looked at, 0 changed, 2 kept, 0 never looked at/)
  await ui.unmount()

  // still there under the message, and nowhere else
  const under = await $.ui.mount(row(FIRST))
  expect((await under.find({ key: `m:${FIRST.slice(0, 24)}` }))?.text).toMatch(/2 choices here, all checked/)
  await under.unmount()
  const other = await $.ui.mount(row(SECOND))
  expect(await other.find({ type: 'Button' })).toBeUndefined()
  await other.unmount()
})

test('changing a choice drafts a message, and sending it settles the choice', async ($, on) => {
  const drafts = engine(on)
  await start($)
  await say($, FIRST)
  await log($, 'a', 'I left refunds out')
  const ui = await $.ui.mount(band)
  await ui.press({ key: 'now' })
  await ui.press({ key: 'change:now:a' })
  expect(drafts).toEqual(['You chose: "I left refunds out" Instead, I want: '])
  // only drafted so far
  expect(await ui.find({ key: 'now' })).toBeDefined()

  await $.prompt.submit({ text: `${drafts[0]}them included` } as any)
  expect(await ui.find({ key: 'now' })).toBeUndefined()
  expect(await report($)).toMatch(/All chats: 1 logged, 1 looked at, 1 changed, 0 kept, 0 never looked at/)
  await ui.unmount()
})

test('the fixed line follows the newest message a person sent', async ($, on) => {
  engine(on)
  await start($)
  await say($, FIRST)
  await log($, 'a', 'I left refunds out')
  const ui = await $.ui.mount(band)
  await say($, SECOND, { origin: { kind: 'task-notification' } })
  await say($, SECOND, { agentId: 'sub' })
  expect(await ui.find({ key: 'now' })).toBeDefined()
  await say($, SECOND)
  expect(await ui.find({ key: 'now' })).toBeUndefined()
  await ui.unmount()
})

test('a prompt the engine does not classify still counts, as under claude -p', async ($, on) => {
  engine(on)
  await start($)
  await say($, FIRST, { origin: { kind: 'unclassified' } })
  await log($, 'a', 'I left refunds out')
  // above the input box for now, so not drawn a second time under the message
  const early = await $.ui.mount(row(FIRST))
  expect(await early.find({ type: 'Button' })).toBeUndefined()
  await early.unmount()
  await say($, SECOND, { origin: { kind: 'unclassified' } })
  const ui = await $.ui.mount(row(FIRST))
  expect(await ui.find({ type: 'Button' })).toBeDefined()
  await ui.unmount()
})

test('a choice without a sentence is refused, and the instructions are added last', async ($, on) => {
  engine(on)
  await start($)
  expect((await log($, 'a', ' ')).deny).toMatch(/plain sentence/)
  const { sections } = await $.prompt.compose({ model: 'm', promptModel: 'm', surfaces: [], tools: [], outputStyle: null, traits: [] } as any)
  expect(sections.map((s: any) => s.id)).toEqual(['intro', 'unasked:choices'])
  // only where the list is drawn is Claude told not to repeat it
  expect(sections[1]!.text).not.toMatch(/Do not describe logged choices again/)
  const drawn = await $.prompt.compose({ model: 'm', promptModel: 'm', surfaces: ['terminal'], tools: [], outputStyle: null, traits: [] } as any)
  expect(drawn.sections[1]!.text).toMatch(/Do not describe logged choices again/)
})

test('correcting one choice keeps the others for that request in view', async ($, on) => {
  const drafts = engine(on)
  await start($)
  await say($, FIRST)
  await log($, 'a', 'I left refunds out')
  await log($, 'b', 'I grouped by month')
  await log($, 'c', 'I left out the test order')
  const ui = await $.ui.mount(band)
  await ui.press({ key: 'now' })
  await ui.press({ key: 'now:a' })
  await ui.press({ key: 'want0:now:a' })
  // one of Claude's own options: a whole sentence, ready to send, not sent
  expect(drafts).toEqual(['You chose: "I left refunds out" Instead, I want: other'])
  await $.prompt.submit({ text: drafts[0]! } as any)
  await say($, SECOND)
  expect((await ui.find({ key: 'now' }))?.text).toMatch(/I made 2 choices without/)
  // an ordinary next message moves on, as before
  await $.prompt.submit({ text: 'now make a chart' } as any)
  await say($, '99999999-2222-4333-8444-555555555555')
  expect(await ui.find({ key: 'now' })).toBeUndefined()
  await ui.unmount()
})

test('the doubted choice leads, and looking without pressing is counted', async ($, on) => {
  engine(on)
  await start($)
  await say($, FIRST)
  await log($, 'a', 'I left refunds out')
  await log($, 'b', 'I guessed the year', true)
  await log($, 'c', 'I grouped by month')
  const ui = await $.ui.mount(band)
  expect((await ui.find({ key: 'now' }))?.text).toMatch(/3 choices without asking you · not sure about 1 · I guessed the year/)
  expect(await report($)).toMatch(/3 logged, 0 looked at, 0 changed, 0 kept, 3 never looked at/)
  await ui.press({ key: 'now' })
  expect((await ui.find({ key: 'now:b' }))?.text).toMatch(/\? not sure · I guessed the year/)
  expect((await ui.find({ key: 'now:a' }))?.text).not.toMatch(/not sure/)
  await say($, SECOND)
  expect(await report($)).toMatch(/3 logged, 3 looked at, 0 changed, 0 kept, 0 never looked at/)
  await ui.unmount()
})

test('in the chat a logged choice is one plain line, and the full call when expanded', async ($, on) => {
  engine(on)
  await start($)
  const call = (isExpanded: boolean) =>
    ({
      plugin: 'unasked',
      component: 'ToolUse',
      requestId: 'a',
      surface: 'terminal',
      props: { tool_use_id: 'a', tool: 'mcp__unasked__log_choice', input: { choice: 'I left refunds out' }, isRunning: false, isErrored: false, isInterrupted: false, isExpanded },
    }) as any
  const quiet = await $.ui.mount(call(false))
  expect(await quiet.find({ type: 'Text', text: /Noted: I left refunds out/ })).toBeDefined()
  await quiet.unmount()
  const full = await $.ui.mount(call(true))
  expect(await full.find({ type: 'Text', text: /engine row/ })).toBeDefined()
  await full.unmount()
})

test('an opened choice is shown alone, with its buttons, until the person goes back', async ($, on) => {
  engine(on)
  await start($)
  await say($, FIRST)
  await log($, 'a', 'I left refunds out')
  await log($, 'b', 'I grouped by month')
  const ui = await $.ui.mount(band)
  await ui.press({ key: 'now' })
  expect(await ui.find({ key: 'all:now' })).toBeDefined()
  await ui.press({ key: 'now:b' })
  expect((await ui.find({ key: 'now' }))?.text).toMatch(/Choice 2 of 2 · back to the list/)
  expect(await ui.find({ key: 'now:a' })).toBeUndefined()
  expect(await ui.find({ key: 'all:now' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /Why: reason b/ })).toBeDefined()
  expect(await ui.find({ key: 'keep:now:b' })).toBeDefined()
  await ui.press({ key: 'now' }) // back, not closed
  expect((await ui.find({ key: 'now' }))?.text).toMatch(/I made 2 choices/)
  expect(await ui.find({ key: 'now:a' })).toBeDefined()
  await ui.unmount()
})

test('where rows are few the question is left out, the reason and buttons stay', async ($, on) => {
  engine(on)
  await start($)
  await say($, FIRST)
  await log($, 'a', 'I left refunds out')
  const small = await $.ui.mount({ ...band, props: { ...band.props, maxRows: 8 } })
  await small.press({ key: 'now' })
  expect(await small.find({ type: 'Text', text: /Question:/ })).toBeUndefined()
  expect(await small.find({ type: 'Text', text: /Why: reason a/ })).toBeDefined()
  expect(await small.find({ key: 'keep:now:a' })).toBeDefined()
  await small.unmount()
})
