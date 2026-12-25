// Run separately with Node 24 and tmux. No Codex login or model calls.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { setTimeout as wait } from 'node:timers/promises'

test('mouse and keyboard open choices, paste unsent drafts and keep choices locally', async () => {
  const dir = mkdtempSync('/tmp/unasked-test-')
  const socket = dir + '/choices'
  const options = { encoding: 'utf8', cwd: import.meta.dirname, timeout: 3000 }
  const tmux = (...args) => execFileSync('tmux', ['-S', dir + '/tmux', '-f', '/dev/null', ...args], options)
  const pane = id => tmux('capture-pane', '-pt', id)
  async function expect(id, text) {
    for (let i = 0; i < 60; i++) {
      if (pane(id).includes(text)) return
      await wait(50)
    }
    assert.fail('Expected ' + text + ' in ' + pane(id))
  }
  const click = y => tmux('send-keys', '-t', '%1', '-l', '\x1b[<0;3;' + y + 'M\x1b[<0;3;' + y + 'm')
  // Show the exact bytes pasted into a bracketed-paste terminal.
  const receiver = "process.stdin.setRawMode(true);process.stdout.write('\\x1b[?2004h');let s='';process.stdin.on('data',b=>{s+=b;console.log(JSON.stringify(s))})"
  try {
    tmux('new-session', '-d', '-x', '150', '-y', '30', process.execPath, '-e', receiver)
    tmux('split-window', '-d', '-l', '1', process.execPath, 'interactive.mjs', '--foldpane-child', socket, '%0')
    await expect('%1', 'No choices')
    const input = JSON.stringify({ id: 1, method: 'tools/call', params: { name: 'log_choice',
      arguments: { reviewId: '12345678-1234-4567-8901-123456789abc', choice: 'I used weeks.', why: 'Seven days', question: 'Group by?',
        alternatives: ['months\r\n\x1b[201~'] } } })
    execFileSync(process.execPath, ['server.mjs', socket], { ...options, input })
    await expect('%1', '1 to review')
    await expect('%1', 'Ctrl+G')
    assert.match(tmux('list-keys', '-T', 'root', 'C-g'), /select-pane/)
    click(1)
    await expect('%1', '› I used weeks.')
    click(2)
    await expect('%1', '[ Instead ]')
    click(6)
    await expect('%0', 'Instead, I want: months')
    assert.equal(pane('%0').trim(), JSON.stringify('\x1b[200~You chose: "I used weeks." Instead, I want: months  [201~\x1b[201~'))
    await expect('%1', '[ Dismiss ]')
    await expect('%1', '[ Edit again ]')
    click(5)
    await expect('%1', 'No choices')

    assert.doesNotMatch(tmux('list-keys', '-T', 'root'), /\sC-g\s+select-pane/)
    const later = input.replace('12345678-', '22345678-')
    const replay = [input, later, later, input.replace('12345678-', '32345678-')].join('\n')
    execFileSync(process.execPath, ['server.mjs', socket], { ...options, input: replay })
    await expect('%1', '2 to review')
    click(1)
    await expect('%1', '[ Dismiss all ]')
    click(4)
    await expect('%1', 'No choices')
    const first = input.replace('12345678-', '42345678-')
    const second = first.replace('weeks.', 'days.')
    execFileSync(process.execPath, ['server.mjs', socket], { ...options, input: first + '\n' + second })
    await expect('%1', '2 to review')
    assert.match(tmux('list-keys', '-T', 'prefix', 'u'), /select-pane/)
    assert.match(tmux('list-keys', '-T', 'root', 'F6'), /select-pane/)
    const focus = () => tmux('select-pane', '-t', '%1', ';', 'send-keys', '-t', '%1', 'C-g')
    const keys = (...names) => tmux('send-keys', '-t', '%1', ...names)
    focus()
    await expect('%1', '▶ › I used weeks.')
    keys('Down')
    await expect('%1', '▶ › I used days.')
    keys('Up', 'Enter')
    await expect('%1', '▶ [ Keep ]')
    keys('Left')
    await expect('%1', '▶ › I used weeks.')
    keys('Down', 'Enter', 'Down')
    await expect('%1', '▶ [ Instead ] months')
    keys('Enter')
    await expect('%0', 'I used days.')
    assert.equal(tmux('display-message', '-p', '#{pane_id}').trim(), '%0')
    assert.doesNotMatch(pane('%0'), /\\[rn]/)
    focus()
    await expect('%1', '▶ [ Dismiss ]')
    keys('Enter')
    await expect('%1', '1 to review')
    keys('Escape')
    await expect('%1', '▸ Unasked')
    assert.equal(tmux('display-message', '-p', '#{pane_id}').trim(), '%0')
  } finally {
    try { tmux('kill-server') } finally { rmSync(dir, { recursive: true, force: true }) }
  }
})
