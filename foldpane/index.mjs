import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { createConnection } from 'node:net'
import { fileURLToPath } from 'node:url'
import { basename, resolve } from 'node:path'
import { mount } from './src/terminal.mjs'

/** One bounded, local event per connection. A missing UI never stalls the tool. */
export function sendEvent(socket, value) {
  if (!socket) return
  const data = JSON.stringify(value)
  if (!data || Buffer.byteLength(data) > 16384) throw new RangeError('Expected up to 16 KiB of JSON')
  const client = createConnection({ path: socket })
  client.on('error', () => {})
  client.setTimeout(1000, () => client.destroy())
  client.end(data)
}

// The launcher restarts the same entry in the lower pane. Create plugin
// state only there, so it never needs to be serialized into a command.
export function launch(options, args = []) {
  const { server, command = 'codex' } = options
  if (process.argv[2] === '--foldpane-child' && process.env.TMUX_PANE) {
    const [, , , socket, target] = process.argv
    process.argv.splice(2, 3)
    return mount(options, socket, target)
  }
  if (!process.stdin.isTTY || !process.stdout.isTTY || process.env.TMUX)
    throw new Error('Start this from a terminal outside tmux.')
  if (server && !/^[a-zA-Z0-9_-]+$/.test(server.name)) throw new Error('Invalid MCP server name')
  // Each tool takes server settings in its own format. Only Codex's is known here.
  if (server && basename(command) !== 'codex') throw new Error('Live events from a server work only with Codex.')
  // tmux reports success even when the command inside it does not exist.
  for (const tool of ['tmux', command]) {
    if (spawnSync('/bin/sh', ['-c', 'command -v "$1"', 'sh', tool], { stdio: 'ignore' }).status)
      throw new Error('Could not find ' + tool + '. Install it and check your PATH.')
  }
  const dir = mkdtempSync('/tmp/foldpane-')
  const socket = dir + '/events'
  const tmux = (...args) => spawnSync('tmux', ['-S', dir + '/tmux', '-f', '/dev/null', ...args], { stdio: 'inherit' })
  const line = [command]
  try {
    if (server) {
      const entry = [fileURLToPath(server.entry), socket]
      line.push('-c', 'mcp_servers.' + server.name + '={command=' + JSON.stringify(process.execPath) +
        ',args=' + JSON.stringify(entry) + '}')
    }
    // tmux parses semicolons in its own arguments. Pass one shell command
    // with each CLI argument quoted to preserve prompts and session names.
    const shellCommand = 'exec ' + [...line, ...args]
      .map(arg => "'" + arg.replaceAll("'", "'\"'\"'") + "'").join(' ')
    const start = tmux('new-session', '-d', '-s', 'panel', '-x', String(process.stdout.columns),
      '-y', String(process.stdout.rows), shellCommand)
    if (start.error || start.status) throw new Error('Could not start tmux.')
    const setup = tmux('set-option', '-g', 'mouse', 'on', ';', 'set-option', '-g', 'status', 'off',
      ';', 'set-option', '-g', 'set-clipboard', 'off',
      ';', 'set-hook', '-g', 'pane-exited', 'if-shell -F "#{==:#{hook_pane},%0}" "kill-session -t panel"',
      ';', 'split-window', '-d', '-v', '-l', '1', process.execPath, resolve(process.argv[1]),
      '--foldpane-child', socket, '%0')
    if (setup.status) throw new Error('Could not open the panel. Check that ' + command + ' starts, or try a taller terminal.')
    process.exitCode = tmux('attach-session', '-t', 'panel').status ?? 1
  } finally {
    spawnSync('tmux', ['-S', dir + '/tmux', 'kill-server'])
    rmSync(dir, { recursive: true, force: true })
  }
}
