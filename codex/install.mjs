import { spawnSync } from 'node:child_process'
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const marker = ' # unasked codex panel'

function codex(...args) {
  const result = spawnSync('codex', args, { stdio: 'inherit' })
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(`Codex command failed: codex ${args.slice(0, 3).join(' ')}`)
}

function install() {
  const args = process.argv.slice(2)
  const uninstall = args.length === 1 && args[0] === '--uninstall'
  if (args.length && !uninstall) throw new Error('Usage: node codex/install.mjs [--uninstall]')

  const { HOME, SHELL, ZDOTDIR } = process.env
  const shell = basename(SHELL ?? '')
  if (!HOME || !['zsh', 'bash'].includes(shell)) {
    throw new Error('The panel installer requires zsh or Bash as your login shell.')
  }

  const startup = shell === 'zsh' ? join(ZDOTDIR || HOME, '.zshrc') : join(HOME, '.bashrc')
  let current = ''
  try {
    current = readFileSync(startup, 'utf8')
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  const enabled = line => line.startsWith("source '") && line.endsWith(marker)
  const lines = current.split('\n')

  if (uninstall) {
    codex('plugin', 'remove', 'unasked@unasked')
    if (lines.some(enabled)) writeFileSync(startup, lines.filter(line => !enabled(line)).join('\n'))
    console.log('Unasked removed. Open a new terminal to reload your shell setup.')
    return
  }

  if (Number(process.versions.node.split('.')[0]) < 24) throw new Error('Unasked requires Node.js 24 or newer.')
  const tmux = spawnSync('tmux', ['-V'], { stdio: 'ignore' })
  if (tmux.status !== 0) throw new Error('Install tmux before installing Unasked for Codex.')
  const root = fileURLToPath(new URL('..', import.meta.url))
  const setup = fileURLToPath(new URL('./shell.sh', import.meta.url))
  if (/[\r\n]/.test(setup)) throw new Error('The checkout path must fit on one line.')
  const line = "source '" + setup.replaceAll("'", "'\"'\"'") + "'" + marker

  codex('plugin', 'marketplace', 'add', root)
  codex('plugin', 'add', 'unasked@unasked')
  if (lines.some(enabled)) {
    const updated = lines.filter(existing => !enabled(existing)).join('\n')
    writeFileSync(startup, updated + (updated && !updated.endsWith('\n') ? '\n' : '') + line + '\n')
  } else {
    appendFileSync(startup, (current && !current.endsWith('\n') ? '\n' : '') + line + '\n')
  }
  console.log(`Clickable panel enabled in ${startup}.`)
  console.log('Open a new terminal, run codex, then use /hooks to trust the Unasked prompt hook.')
}

try {
  install()
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
