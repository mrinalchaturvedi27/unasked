import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { INSTRUCTIONS, TOOL } from '../hooks/instructions.ts'

const root = new URL('../', import.meta.url)
const read = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'))
const plugin = read('.codex-plugin/plugin.json')

function run(args, input, cwd) {
  const result = spawnSync(process.execPath, args, { input, encoding: 'utf8', cwd, timeout: 5000 })
  assert.equal(result.status, 0, result.stderr)
  return result.stdout.trim().split('\n').map(line => JSON.parse(line))
}

test('Codex selects a dedicated prompt hook and keeps the shared instructions', () => {
  const { hooks } = read(plugin.hooks)
  const [hook] = hooks.UserPromptSubmit[0].hooks
  assert.equal(hook.command, 'node "${PLUGIN_ROOT}/codex/prompt.mjs"')
  const [output] = run([fileURLToPath(new URL('codex/prompt.mjs', root))], '{}', import.meta.dirname)
  const { hookEventName, additionalContext } = output.hookSpecificOutput
  assert.equal(hookEventName, 'UserPromptSubmit')
  assert.ok(additionalContext.includes(INSTRUCTIONS))
  assert.match(additionalContext, /numbered/)
  assert.ok(read('hooks/hooks.json').modules.includes('./register.tsx'))
})

test('the installed stdio command advertises and handles log_choice', () => {
  const { command, args, cwd } = read(plugin.mcpServers).mcpServers.unasked
  assert.equal(command, 'node')
  const call = (id, args) => ({ id, method: 'tools/call', params: { name: TOOL.name, arguments: args } })
  const messages = [
    { id: 0, method: 'initialize', params: { protocolVersion: '2025-06-18' } },
    { method: 'notifications/initialized' },
    { id: 1, method: 'tools/list' },
    call(2, { choice: '   ', question: 'What?', why: 'Reason' }),
    call(3, { choice: 'I excluded\n refunds.', question: 'Include refunds?', why: 'Net sales' }),
    { id: 4, method: 'tools/call', params: { name: 'unknown' } },
    { id: 5, method: 'ping' },
    call(6, { choice: 'x'.repeat(201), question: 'What?', why: 'Reason' }),
  ]
  const input = messages.map(m => JSON.stringify({ jsonrpc: '2.0', ...m })).join('\n') + '\n'
  const replies = run(args, input, new URL(cwd, root))
  assert.deepEqual(replies.map(r => r.id), [0, 1, 2, 3, 4, 5, 6])
  assert.equal(replies[6].result.isError, true)
  assert.equal(replies[0].result.protocolVersion, '2025-06-18')
  assert.equal(replies[1].result.tools[0].inputSchema.properties.choice.maxLength, 200)
  assert.equal(replies[2].result.isError, true)
  assert.equal(replies[3].result.content[0].text, 'Noted: I excluded refunds.')
  assert.equal(replies[4].error.code, -32602)
  assert.deepEqual(replies[5].result, {})
})
