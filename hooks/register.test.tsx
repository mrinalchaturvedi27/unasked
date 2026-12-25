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

const log = ($: any, id: string, choice: string) =>
  $.tool.call({
    tool: 'mcp__unasked__log_choice',
    tool_use_id: id,
    choice,
    question: `Question ${id}?`,
    why: `reason ${id}`,
    alternatives: ['other'],
    affects_results: true,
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
  expect((await ui.find({ key: 'now' }))?.text).toMatch(/I made 2 choices without asking you · I grouped by month/)

  await ui.press({ key: 'now' })
  await ui.press({ key: 'now:a' })
  expect(await ui.find({ type: 'Text', text: /Why: reason a/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /Other options: other/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /affects your results/ })).toBeDefined()
  await ui.press({ key: 'keep:now:a' })
  expect((await ui.find({ key: 'now' }))?.text).toMatch(/I made 1 choice without/)
  await ui.press({ key: 'keep:now:b' })
  expect(await ui.find({ key: 'now' })).toBeUndefined()
  expect(await report($)).toMatch(/All chats: 2 logged, 2 kept, 0 changed, 0 never checked/)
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

  await $.prompt.submit({ text: `${drafts[0]}them included` })
  expect(await ui.find({ key: 'now' })).toBeUndefined()
  expect(await report($)).toMatch(/All chats: 1 logged, 0 kept, 1 changed, 0 never checked/)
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
})
