#!/usr/bin/env node
const panels = ['prompts', 'review']
const [, , first] = process.argv

if (['-h', '--help'].includes(first)) {
  console.log(`Usage: foldpane [panel] [tool] [arguments for the tool]

Panels
  prompts   Ready-made prompts to insert and edit (default)
  review    Changed files in this Git folder, with review prompts

The tool is the AI command-line tool to open above the panel (default: codex).

Examples
  foldpane
  foldpane claude
  foldpane review claude --continue

Needs tmux. Start it outside tmux.`)
} else {
  // launch() starts this file again inside the panel pane without the panel's
  // name, so the name travels in the environment.
  if (first !== '--foldpane-child') process.env.FOLDPANE_PANEL = panels.includes(first) ? first : 'prompts'
  if (panels.includes(first)) process.argv.splice(2, 1)
  try {
    await import('./examples/' + process.env.FOLDPANE_PANEL + '.mjs')
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
