#!/usr/bin/env node
// launch() starts this file again inside the panel pane without the panel's
// name, so the name travels in the environment.
const panels = ['prompts', 'review']
const [, , arg = 'prompts'] = process.argv
const name = arg === '--foldpane-child' ? process.env.FOLDPANE_PANEL : arg

if (panels.includes(name)) {
  process.env.FOLDPANE_PANEL = name
  try {
    await import('./examples/' + name + '.mjs')
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
} else {
  const asked = ['-h', '--help'].includes(name)
  console[asked ? 'log' : 'error'](`Usage: foldpane [panel]

  prompts   Ready-made prompts to insert and edit (default)
  review    Changed files in this Git folder, with review prompts

Needs tmux and Codex CLI. Start it outside tmux.`)
  process.exitCode = asked ? 0 : 1
}
