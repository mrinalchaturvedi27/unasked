import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { sendEvent } from 'foldpane'

const receiver = "process.stdin.setRawMode(true);process.stdout.write('\\x1b[?2004h');process.stdin.on('data',b=>console.log(JSON.stringify(String(b))))"
for (const example of ['prompts', 'review', 'events']) {
  test('terminal interaction with ' + example, async t => {
    const cwd = mkdtempSync('/tmp/kit-test-')
    const socket = cwd + '/events'
    const run = (cmd, ...args) => execFileSync(cmd, args, { cwd, encoding: 'utf8', timeout: 5000 })
    const tmux = (...args) => run('tmux', '-S', cwd + '/tmux', '-f', '/dev/null', ...args)
    const pane = id => tmux('capture-pane', '-pt', id)
    async function visible(id, value) {
      for (let attempt = 0; attempt < 60; attempt++) {
        if (pane(id).includes(value)) return
        await wait(50)
      }
      assert.fail('Expected ' + value + ' in ' + pane(id))
    }
    t.after(() => {
      try { tmux('kill-server') } catch {}
      rmSync(cwd, { recursive: true, force: true })
    })
    if (example === 'review') {
      const git = (...args) => run('git', '-c', 'core.hooksPath=/dev/null', ...args)
      git('init', '-q')
      writeFileSync(cwd + '/a file.md', 'hello')
      git('add', 'a file.md')
      git('-c', 'user.name=Fixture', '-c', 'user.email=test@example.invalid', 'commit', '--no-gpg-sign', '-qm', 'fixture')
      writeFileSync(cwd + '/a file.md', 'changed')
    }
    const script = resolve(import.meta.dirname, example === 'events' ? 'fixture.mjs' : '../examples/' + example + '.mjs')
    tmux('new-session', '-d', '-x', '180', '-y', '30', process.execPath, '-e', receiver)
    tmux('split-window', '-d', '-l', '1', process.execPath, script, '--foldpane-child', socket, '%0')
    if (example === 'events') {
      await visible('%1', 'Nothing to review')
      sendEvent(socket, { id: 'one', title: 'New task' })
      await visible('%1', 'New task')
      sendEvent(socket, { id: 'one', title: 'Updated task' })
      await visible('%1', 'Updated task')
      assert.match(pane('%1'), /1 to review/)
    }
    await visible('%1', 'Ctrl+G')
    tmux('select-pane', '-t', '%1', ';', 'send-keys', '-t', '%1', 'C-g', 'Enter')
    const expected = { prompts: 'Find the smallest reproduction', review: 'path "a file.md"', events: 'Work on Updated task' }
    await visible('%1', '▶ ')
    tmux('send-keys', '-t', '%1', 'Enter')
    await visible('%0', '200~')
    const draft = JSON.parse(pane('%0').trim())
    assert.ok(draft.includes(expected[example]), draft)
    assert.match(draft, /^\x1b\[200~[^\r\n]+\x1b\[201~$/)
  })
}
