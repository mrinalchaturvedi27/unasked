import { atom, memberOf, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Choice, Totals } from '../types'
import { add, correctedBy, cut, draftFor, fromInput, inOrder, messageKey, see, settle, unseen } from './choices'
import { INSTRUCTIONS, QUIET, TOOL } from './instructions'

const ORANGE = '#ff8700' // a choice nobody has checked, nothing else

const choices = atom({ plugin: 'unasked', key: 'choices' } as const, [])
const message = atom({ plugin: 'unasked', key: 'message' } as const, '')
const carried = atom({ plugin: 'unasked', key: 'carried' } as const, [])
const correcting = atom({ plugin: 'unasked', key: 'correcting' } as const, false)
const open = atom({ plugin: 'unasked', key: 'open' } as const, false) // a family: is this list open
const openRow = atom({ plugin: 'unasked', key: 'openRow' } as const, '') // a family: the choice opened in it
const TAG = 'not sure · '
const LOG_TOOL = 'mcp__unasked__log_choice'
const LOG_TOOL_ONLY = /^mcp__unasked__log_choice$/ // a pattern: the name is not among the engine's own tools
const at = (id: string) => ({ requestId: id })

/** Who a message can come from and still be the person's own. `claude -p` rows are unclassified. */
const PEOPLE = ['composer', 'bridge', 'sdk', 'projects-relay', 'unclassified']

/** Count across all chats. Other chats write too, so try again when one got in between. */
const count = async ($: EngineInterface, key: keyof Totals, by: number): Promise<void> => {
  for (let tries = 0; by > 0 && tries < 5; tries++) {
    const held = await $.store.get('totals', { isVersioned: true })
    const totals = { logged: 0, seen: 0, kept: 0, changed: 0, ...(held.value as Partial<Totals> | undefined) }
    totals[key] += by
    if ((await $.store.set('totals', totals, { ifVersion: held.version })).isSet) return
  }
}

const decide = async (
  $: EngineInterface,
  ids: readonly string[],
  status: 'kept' | 'changed',
): Promise<void> => {
  const openIds = (await read($, choices)).filter(c => c.status === 'open').map(c => c.id)
  const settled = ids.filter(id => openIds.includes(id))
  if (settled.length === 0) return
  await update($, choices, list => settle(list, settled, status), { lasts: 'transcript' })
  await count($, status, settled.length)
}

/** Start a correction in the input box, after anything already typed there. Never sent from here. */
const startChange = async ($: EngineInterface, c: Choice, want = ''): Promise<void> => {
  const box = await $.prompt.read()
  await $.prompt.fill({ text: (box.text.trim() ? '\n' : '') + draftFor(c, want), mode: 'append' })
}

/** Open or close a list. Opening it is the person looking at what is in it. */
const toggle = async ($: EngineInterface, id: string, list: readonly Choice[]): Promise<void> => {
  await update($, memberOf(open, at(id)), was => !was)
  const fresh = unseen(await read($, choices), list.map(c => c.id))
  if (fresh.length === 0) return
  await update($, choices, all => see(all, fresh), { lasts: 'transcript' })
  await count($, 'seen', fresh.length)
}

/**
 * The clickable line. Open, it lists the choices; with one of them opened it shows that one alone,
 * since the rows above the input box are few and the buttons must stay in view.
 */
const line = async (
  $: EngineInterface,
  { Box, Button, Text }: ReturnType<EngineInterface['ui']['resolve']>,
  { id, list, width, maxRows = 99 }: { id: string; list: readonly Choice[]; width: number; maxRows?: number },
) => {
  const isListOpen = await read($, memberOf(open, at(id)))
  const unchecked = list.filter(c => c.status === 'open')
  const ordered = inOrder(list)
  const n = unchecked.length || list.length
  const doubted = unchecked.filter(c => c.unsure).length
  const head =
    unchecked.length > 0
      ? `I made ${n} ${n === 1 ? 'choice' : 'choices'} without asking you${doubted > 0 && doubted < n ? ` · not sure about ${doubted}` : ''}`
      : `${n} ${n === 1 ? 'choice' : 'choices'} here, all checked`
  const first = inOrder(unchecked.length > 0 ? unchecked : list)[0]!
  const picked = await read($, memberOf(openRow, at(id)))
  const one = !isListOpen ? undefined : list.length === 1 ? list[0] : list.find(c => c.id === picked)
  const isAlone = one !== undefined && list.length > 1
  const pick = (c?: Choice) => update($, memberOf(openRow, at(id)), was => (c && was !== c.id ? c.id : ''))
  const mark = (c: Choice) => ({ open: '? ', kept: '✓ ', changed: '↻ ' })[c.status]
  const tag = (c: Choice) => (c.unsure && c.status === 'open' ? TAG : '')

  const rows = []
  for (const c of one || !isListOpen ? [] : ordered) {
    rows.push(
      <Button key={`${id}:${c.id}`} plain onPress={() => pick(c)}>
        <Text dimColor>{'  ▸ '}</Text>
        <Text color={c.status === 'open' ? ORANGE : undefined}>{mark(c)}</Text>
        <Text dimColor>{tag(c)}</Text>
        <Text>{cut(c.choice, width - 6 - tag(c).length)}</Text>
      </Button>,
    )
  }
  if (one) {
    const c = one
    const rowId = `${id}:${c.id}`
    rows.push(
      <Box flexDirection="column">
        <Button key={rowId} plain onPress={() => pick()}>
          <Box>
            <Text dimColor>{' ▾ '}</Text>
            <Text color={c.status === 'open' ? ORANGE : undefined}>{mark(c)}</Text>
            <Box flexShrink={1}>
              <Text>
                <Text dimColor>{tag(c)}</Text>
                {c.choice}
              </Text>
            </Box>
          </Box>
        </Button>
        <Box flexDirection="column" paddingLeft={6}>
          {maxRows >= 12 && <Text dimColor>Question: {c.question || 'not given'}</Text>}
          <Text dimColor>Why: {c.why || 'no reason was given'}</Text>
          {c.status === 'open' && (
            <Box flexDirection="row" flexWrap="wrap" columnGap={1}>
              <Button key={`keep:${rowId}`} label="OK, keep it" onPress={() => decide($, [c.id], 'kept')} />
              {c.alternatives.map((want, i) => (
                <Button
                  key={`want${i}:${rowId}`}
                  label={`Instead: ${cut(want, width - 20)}`}
                  onPress={() => startChange($, c, want)}
                />
              ))}
              <Button
                key={`change:${rowId}`}
                label={c.alternatives.length > 0 ? 'Instead: something else' : 'Change it'}
                onPress={() => startChange($, c)}
              />
            </Box>
          )}
        </Box>
      </Box>,
    )
  }

  return (
    <Box flexDirection="column">
      <Button key={id} plain onPress={() => (isAlone ? pick() : toggle($, id, list))}>
        <Text dimColor>{isListOpen ? '▾ ' : '▸ '}</Text>
        <Text color={unchecked.length > 0 ? ORANGE : undefined}>
          {isAlone ? `Choice ${ordered.indexOf(one!) + 1} of ${list.length}` : head}
        </Text>
        <Text dimColor>
          {isAlone ? ' · back to the list' : isListOpen ? '' : ` · ${cut(first.choice, width - head.length - 5)}`}
        </Text>
      </Button>
      {rows}
      {isListOpen && !one && unchecked.length > 1 && (
        <Box paddingLeft={2}>
          <Button
            key={`all:${id}`}
            label="Keep all"
            onPress={() => decide($, unchecked.map(c => c.id), 'kept')}
          />
        </Box>
      )}
    </Box>
  )
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.tool.register(TOOL)
    await $.command.register({
      name: 'unasked',
      description: 'How many choices Claude logged, and how many you kept or changed',
    })
    return next(e)
  })

  on('prompt.compose', async ($, e, next) => {
    const { sections } = await next(e)
    // Where nothing draws the list (claude -p, the SDK), the reply is the only place to say it.
    const text = e.surfaces.length > 0 ? `${INSTRUCTIONS}\n\n${QUIET}` : INSTRUCTIONS
    return { sections: [...sections, { id: 'unasked:choices', text, scope: 'session' as const }] }
  })

  // Remember which message is being answered. Notifications and other agents do not count.
  on('session.append', { door: 'prompt' }, async ($, e, next) => {
    const kept = await next(e)
    if (!e.agentId && !e.message.isMeta && PEOPLE.includes(e.origin.kind)) {
      // A correction is still about the earlier request, so its other choices stay in view.
      const before = await read($, message)
      const isCorrection = await read($, correcting)
      await update($, carried, list => (isCorrection && before ? [...list, before].slice(-10) : []), { lasts: 'transcript' })
      await update($, correcting, () => false)
      await update($, message, () => messageKey(e.uuid), { lasts: 'transcript' })
    }
    return kept
  })

  // Answered here, ahead of the permission check: it only adds a line to this add-on's own list.
  on('tool.call', { tool: LOG_TOOL_ONLY }, async ($, e) => {
    const input = e as unknown as Record<string, unknown>
    const one = fromInput(input, e.tool_use_id ?? crypto.randomUUID(), await read($, message))
    if (!one) return { deny: 'Give "choice" as one plain sentence.' }
    const before = await read($, choices)
    if (add(before, one).some(c => c.id === one.id)) {
      await update($, choices, list => add(list, one), { lasts: 'transcript' })
      await count($, 'logged', 1)
    }
    return { result: 'Logged. The user can see it.' }
  })

  // A sent correction settles the choice it quotes.
  on('prompt.submit', async ($, e, next) => {
    // Said before the message is passed on: the engine adds it to the chat inside next().
    const ids = correctedBy(await read($, choices), e.text)
    await update($, correcting, () => ids.length > 0)
    const done = await next(e)
    await decide($, ids, 'changed')
    return done
  })

  on('command.run', { command: 'unasked' }, async $ => {
    const t = { logged: 0, seen: 0, kept: 0, changed: 0, ...((await $.store.get('totals')) as Partial<Totals> | undefined) }
    const here = await read($, choices)
    return {
      text: [
        `All chats: ${t.logged} logged, ${Math.max(t.seen, t.kept + t.changed)} looked at, ${t.changed} changed, ${t.kept} kept, ${Math.max(0, t.logged - Math.max(t.seen, t.kept + t.changed))} never looked at.`,
        `This chat: ${here.length} logged, ${here.filter(c => c.status === 'open').length} not checked yet.`,
      ].join('\n'),
    }
  })

  // In the chat, a logged choice is one quiet line, not the tool's raw fields. ctrl+o still shows all.
  on('ui.render', { component: 'ToolUse' }, async ($, e, next) => {
    if (e.props.tool !== LOG_TOOL || e.props.isExpanded || e.props.isErrored) return next(e)
    const { Text } = $.ui.resolve(e)
    const said = (e.props.input as { choice?: unknown } | null)?.choice
    const width = (e.viewport?.columns ?? 80) - 12
    return <Text dimColor>{`  Noted: ${cut(typeof said === 'string' ? said : 'a choice', width)}`}</Text>
  })
  on('ui.render', { component: 'ToolResult' }, async ($, e, next) => {
    if (e.props.tool !== LOG_TOOL || e.props.isExpanded || e.props.isErrored) return next(e)
    const { Box } = $.ui.resolve(e)
    return <Box />
  })

  // History: under each message, every choice made while answering it.
  on('ui.render', { component: 'UserMessage' }, async ($, e, next) => {
    const key = messageKey(e.requestId)
    const list = (await read($, choices)).filter(c => c.message === key)
    if (list.length === 0) return next(e)
    // While these are above the input box they are not drawn twice.
    const above = [await read($, message), ...(await read($, carried))]
    if (above.includes(key) && list.some(c => c.status === 'open')) return next(e)

    const row = await next(e)
    const ui = $.ui.resolve(e)
    const width = (e.viewport?.columns ?? 80) - 4
    return (
      <ui.Box flexDirection="column">
        {row}
        <ui.Box paddingLeft={2}>{await line($, ui, { id: `m:${key}`, list, width })}</ui.Box>
      </ui.Box>
    )
  })

  // Now: above the input box, unchecked choices for the newest message.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const newest = await read($, message)
    const shown = [newest, ...(await read($, carried))]
    const list = (await read($, choices)).filter(c => c.status === 'open' && shown.includes(c.message))
    if (list.length === 0 || e.props.hasSurvey) return next(e)
    return line($, $.ui.resolve(e), { id: 'now', list, width: e.props.bodyColumns, maxRows: e.props.maxRows })
  })
}
