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
const open = atom({ plugin: 'unasked', key: 'open' } as const, false) // a family
const LOG_TOOL = 'mcp__unasked__log_choice'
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

/** The clickable line and, once open, the choices under it. */
const line = async (
  $: EngineInterface,
  { Box, Button, Text }: ReturnType<EngineInterface['ui']['resolve']>,
  { id, list, width }: { id: string; list: readonly Choice[]; width: number },
) => {
  const isListOpen = await read($, memberOf(open, at(id)))
  const unchecked = list.filter(c => c.status === 'open')
  const n = unchecked.length || list.length
  const head =
    unchecked.length > 0
      ? `I made ${n} ${n === 1 ? 'choice' : 'choices'} without asking you`
      : `${n} ${n === 1 ? 'choice' : 'choices'} here, all checked`
  const first = inOrder(unchecked.length > 0 ? unchecked : list)[0]!

  const rows = []
  for (const c of isListOpen ? inOrder(list) : []) {
    const rowId = `${id}:${c.id}`
    const isShown = list.length === 1 || (await read($, memberOf(open, at(rowId))))
    const mark = { open: '? ', kept: '✓ ', changed: '↻ ' }[c.status]
    rows.push(
      <Box flexDirection="column">
        <Button key={rowId} plain onPress={() => update($, memberOf(open, at(rowId)), was => !was)}>
          <Text dimColor>{isShown ? '  ▾ ' : '  ▸ '}</Text>
          <Text color={c.status === 'open' ? ORANGE : undefined}>{mark}</Text>
          <Text>{isShown ? c.choice : cut(c.choice, width - 6)}</Text>
        </Button>
        {isShown && (
          <Box flexDirection="column" paddingLeft={6}>
            <Text dimColor>Question: {c.question || 'not given'}</Text>
            <Text dimColor>Why: {c.why || 'no reason was given'}</Text>
            {c.unsure && <Text dimColor>Claude was not sure about this one.</Text>}
            {c.status === 'open' && (
              <Box flexDirection="column">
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
        )}
      </Box>,
    )
  }

  return (
    <Box flexDirection="column">
      <Button key={id} plain onPress={() => toggle($, id, list)}>
        <Text dimColor>{isListOpen ? '▾ ' : '▸ '}</Text>
        <Text color={unchecked.length > 0 ? ORANGE : undefined}>{head}</Text>
        <Text dimColor>{isListOpen ? '' : ` · ${cut(first.choice, width - head.length - 5)}`}</Text>
      </Button>
      {rows}
      {isListOpen && unchecked.length > 1 && (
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
  on('tool.call', { tool: LOG_TOOL }, async ($, e) => {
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
    return line($, $.ui.resolve(e), { id: 'now', list, width: e.props.bodyColumns })
  })
}
