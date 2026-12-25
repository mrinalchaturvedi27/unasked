import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'

const cli = resolve(import.meta.dirname, '../cli.mjs')
const which = name => execFileSync('/bin/sh', ['-c', 'command -v ' + name], { encoding: 'utf8' }).trim()
// Stands in for the AI tool: prints its arguments, enables bracketed paste, prints its input and exits on q.
const host = `#!${process.execPath}
process.stdin.setRawMode(true)
console.log('ARGS ' + JSON.stringify(process.argv.slice(2)))
console.log('\\x1b[?2004hREADY ' + process.env.TMUX.split(',')[0] + ' END')
process.stdin.on('data', data => String(data) === 'q' ? process.exit() : console.log(JSON.stringify(String(data))))
`

// Runs the launcher in an outer terminal whose PATH holds only the named tools.
function start(t, tools, ...args) {
  const cwd = mkdtempSync('/tmp/kit-test-')
  const bin = cwd + '/bin'
  mkdirSync(bin)
  for (const name of ['ps', ...tools]) {
    if (['codex', 'claude'].includes(name)) writeFileSync(bin + '/' + name, host, { mode: 0o755 })
    else symlinkSync(name === 'node' ? process.execPath : which(name), bin + '/' + name)
  }
  // npx also starts the command through a link.
  symlinkSync(cli, bin + '/foldpane')
  const outer = which('tmux')
  const tmux = (...args) => execFileSync(outer, ['-S', cwd + '/tmux', '-f', '/dev/null', ...args],
    { cwd, encoding: 'utf8', timeout: 5000 })
  t.after(() => {
    try { tmux('kill-server') } catch {}
    rmSync(cwd, { recursive: true, force: true })
  })
  tmux('new-session', '-d', '-x', '180', '-y', '30', '/usr/bin/env', '-u', 'TMUX', '-u', 'TMUX_PANE',
    'PATH=' + bin, 'SHELL=/bin/sh', '/bin/sh', '-c', 'node "$0" "$@"; echo "EXIT=$?"; read -r _',
    bin + '/foldpane', ...args)
  return {
    keys: (...args) => tmux('send-keys', ...args),
    async visible(value) {
      let screen
      for (let attempt = 0; attempt < 100; attempt++) {
        screen = tmux('capture-pane', '-p')
        if (screen.includes(value)) return screen
        await wait(50)
      }
      assert.fail('Expected ' + value + ' in ' + screen)
    },
  }
}

test('launch opens the panel, inserts a draft and cleans up on exit', async t => {
  const { keys, visible } = start(t, ['node', 'tmux', 'codex'])
  const dir = dirname((await visible(' END')).match(/READY (\S+) END/)[1])
  await visible('Prompt library · 2 to review · Ctrl+G')
  assert.ok(existsSync(dir))
  for (const shortcut of [['F6'], ['C-b', 'u']]) {
    keys(...shortcut)
    await visible('▶ › Reproduce a bug')
    keys('Escape')
    await visible('▸ Prompt library')
  }
  keys('C-g')
  await visible('▶ › Reproduce a bug')
  keys('Enter')
  await visible('▶ Investigate')
  keys('Enter')
  await visible('200~Find the smallest reproduction')
  await visible('Draft inserted')
  keys('q')
  await visible('EXIT=0')
  assert.ok(!existsSync(dir), 'Expected the private session folder to be removed')
})

for (const missing of ['codex', 'tmux']) {
  test('launch names ' + missing + ' when it is missing', async t => {
    const { visible } = start(t, ['node', 'tmux', 'codex'].filter(name => name !== missing))
    const screen = await visible('EXIT=1')
    assert.match(screen, new RegExp('Could not find ' + missing + '\\.'))
  })
}

test('the command opens the panel it was asked for', async t => {
  const { visible } = start(t, ['node', 'tmux', 'codex'], 'review')
  await visible('No tracked changes available')
})

test('the command opens the tool it was given, with its arguments', async t => {
  const { keys, visible } = start(t, ['node', 'tmux', 'claude'], 'prompts', 'claude', '--resume', "it's; here")
  await visible('ARGS ["--resume","it\'s; here"]')
  await visible('Prompt library')
  keys('C-g')
  await visible('▶ › Reproduce a bug')
  keys('Enter')
  await visible('▶ Investigate')
  keys('Enter')
  await visible('200~Find the smallest reproduction')
})

test('a draft is never inserted into a shell', async t => {
  const { keys, visible } = start(t, ['node', 'tmux', 'bash'], 'bash', '--norc', '--noprofile')
  await visible('Prompt library')
  keys('C-g')
  await visible('▶ › Reproduce a bug')
  keys('Enter')
  await visible('▶ Investigate')
  keys('Enter')
  assert.doesNotMatch(await visible('Not inserted'), /Find the smallest reproduction/)
})

test('a draft is never inserted into a program the tool opened', async t => {
  // bash plays the tool. Job control puts the program it opens in front.
  const { keys, visible } = start(t, ['node', 'tmux', 'bash', 'codex'],
    'bash', '--norc', '--noprofile', '-c', 'set -m; codex; true')
  await visible(' END')
  await visible('Prompt library')
  keys('C-g')
  await visible('▶ › Reproduce a bug')
  keys('Enter')
  await visible('▶ Investigate')
  keys('Enter')
  assert.doesNotMatch(await visible('Not inserted'), /Find the smallest reproduction/)
})

test('the command names a tool that does not exist', async t => {
  const { visible } = start(t, ['node', 'tmux'], 'unknown')
  assert.match(await visible('EXIT=1'), /Could not find unknown\./)
})

test('the command explains itself', async t => {
  const { visible } = start(t, ['node'], '--help')
  assert.match(await visible('EXIT=0'), /Usage: foldpane/)
})
