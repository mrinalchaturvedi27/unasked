import { atom, memberOf, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Choice, Totals } from '../types'
import { add, correctedBy, cut, draftFor, fromInput, messageKey, settle } from './choices'
import { INSTRUCTIONS, TOOL } from './instructions'

const ORANGE = '#ff8700' // a choice nobody has checked, nothing else

const choices = atom({ plugin: 'unasked', key: 'choices' } as const, [])
const message = atom({ plugin: 'unasked', key: 'message' } as const, '')
const open = atom({ plugin: 'unasked', key: 'open' } as const, false) // a family
const at = (id: string) => ({ requestId: id })

/** Who a message can come from and still be the person's own. `claude -p` rows are unclassified. */
const PEOPLE = ['composer', 'bridge', 'sdk', 'projects-relay', 'unclassified']

/** Count across all chats. Other chats write too, so try again when one got in between. */
const count = async ($: EngineInterface, key: keyof Totals, by: number): Promise<void> => {
  for (let tries = 0; by > 0 && tries < 5; tries++) {
    const held = await $.store.get('totals', { isVersioned: true })
    const totals = { logged: 0, kept: 0, changed: 0, ...(held.value as Partial<Totals> | undefined) }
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

/** Start a correction in the input box, after anything already typed there. */
const startChange = async ($: EngineInterface, c: Choice): Promise<void> => {
  const box = await $.prompt.read()
  await $.prompt.fill({ text: (box.text.trim() ? '\n' : '') + draftFor(c), mode: 'append' })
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
  const latest = (unchecked.length > 0 ? unchecked : list).at(-1)!

  const rows = []
  for (const c of isListOpen ? [...list].reverse() : []) {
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
            {c.alternatives.length > 0 && (
              <Text dimColor>Other options: {c.alternatives.join(', ')}</Text>
            )}
            {c.affectsResults && <Text dimColor>This affects your results.</Text>}
            {c.status === 'open' && (
              <Box gap={1}>
                <Button key={`keep:${rowId}`} label="OK, keep it" onPress={() => decide($, [c.id], 'kept')} />
                <Button key={`change:${rowId}`} label="Change it" onPress={() => startChange($, c)} />
              </Box>
            )}
          </Box>
        )}
      </Box>,
    )
  }

  return (
    <Box flexDirection="column">
      <Button key={id} plain onPress={() => update($, memberOf(open, at(id)), was => !was)}>
        <Text dimColor>{isListOpen ? '▾ ' : '▸ '}</Text>
        <Text color={unchecked.length > 0 ? ORANGE : undefined}>{head}</Text>
        <Text dimColor>{isListOpen ? '' : ` · ${cut(latest.choice, width - head.length - 5)}`}</Text>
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
    return {
      sections: [...sections, { id: 'unasked:choices', text: INSTRUCTIONS, scope: 'session' as const }],
    }
  })

  // Remember which message is being answered. Notifications and other agents do not count.
  on('session.append', { door: 'prompt' }, async ($, e, next) => {
    const kept = await next(e)
    if (!e.agentId && !e.message.isMeta && PEOPLE.includes(e.origin.kind)) {
      await update($, message, () => messageKey(e.uuid), { lasts: 'transcript' })
    }
    return kept
  })

  // Answered here, ahead of the permission check: it only adds a line to this add-on's own list.
  on('tool.call', { tool: 'mcp__unasked__log_choice' }, async ($, e) => {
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
    const done = await next(e)
    await decide($, correctedBy(await read($, choices), e.text), 'changed')
    return done
  })

  on('command.run', { command: 'unasked' }, async $ => {
    const t = { logged: 0, kept: 0, changed: 0, ...((await $.store.get('totals')) as Partial<Totals> | undefined) }
    const here = await read($, choices)
    return {
      text: [
        `All chats: ${t.logged} logged, ${t.kept} kept, ${t.changed} changed, ${Math.max(0, t.logged - t.kept - t.changed)} never checked.`,
        `This chat: ${here.length} logged, ${here.filter(c => c.status === 'open').length} not checked yet.`,
      ].join('\n'),
    }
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
    const list = (await read($, choices)).filter(c => c.status === 'open' && c.message === newest)
    if (list.length === 0 || e.props.hasSurvey) return next(e)
    return line($, $.ui.resolve(e), { id: 'now', list, width: e.props.bodyColumns })
  })
}
