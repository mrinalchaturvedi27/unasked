import { createServer } from 'node:net'
import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { clean, upsert } from './items.mjs'

export function mount(options, socket, target) {
  const { stdin, stdout } = process
  const tmux = (args, input) => spawnSync('tmux', args, { input, encoding: 'utf8' })
  const open = () => items.toSorted((a, b) => Number(b.priority) - Number(a.priority))
  let items = (options.items?.() ?? []).reduce(upsert, [])
  let expanded = false, selected, offset = 0, actions = [], notice = ''
  let keyboard = false, cursor, buttons = []
  const orange = '\x1b[38;5;208m'
  const blue = '\x1b[96m'
  const reset = '\x1b[0m'

  function returnToHost() {
    keyboard = false
    cursor = undefined
    tmux(['select-pane', '-t', target])
  }

  // Paste only into the tool the launcher started. Refuse a shell, a program
  // the tool opened (such as an editor), a scrollback view or a tool that would
  // treat pasted text as typing. tmux before 3.7 leaves that last flag empty.
  function acceptsPaste() {
    const state = tmux(['display-message', '-p', '-t', target,
      '#{pane_in_mode}:#{bracket_paste_flag}:#{pane_pid}:#{pane_current_command}']).stdout?.trim()
    const [, pid, command] = state?.match(/^0:1?:(\d+):(.+)$/) ?? []
    if (!pid || /^-?(?:sh|bash|zsh|fish|dash|ksh|tcsh|csh|nu|pwsh)$/.test(command)) return false
    const foreground = spawnSync('ps', ['-o', 'tpgid=', '-p', pid], { encoding: 'utf8' })
    return foreground.stdout?.trim() === pid
  }

  function paste(draft) {
    const name = randomUUID()
    if (!acceptsPaste() ||
        tmux(['load-buffer', '-b', name, '-'], draft).status !== 0 ||
        tmux(['paste-buffer', '-p', '-d', '-b', name, '-t', target]).status !== 0) {
      tmux(['delete-buffer', '-b', name])
      notice = 'Not inserted. Go back to the prompt above and try again.'
      return
    }
    returnToHost()
    notice = 'Draft inserted. Edit it above, then press Enter to send.'
    return true
  }

  function expand(value) {
    expanded = value
    selected = undefined
    offset = 0
    tmux(['resize-pane', '-t', process.env.TMUX_PANE, '-y', value ? '8' : '1'])
  }

  let shortcutBound = false
  function draw() {
    const list = open()
    // Leave Ctrl+G available to the tool above whenever the panel is empty.
    if (shortcutBound !== Boolean(list.length)) {
      shortcutBound = Boolean(list.length)
      tmux(shortcutBound ? ['bind-key', '-n', 'C-g', focus] : ['unbind-key', '-n', 'C-g'])
    }
    if (!list.length) {
      if (expanded) expand(false)
      if (keyboard) returnToHost()
    }
    const entry = list.find(c => c.id === selected)
    if (!entry) selected = undefined
    const rows = []
    const row = (text, run, color = '', key = text) => rows.push({ text, run, color, key })
    if (entry) {
      row('‹ Back    ' + entry.title, () => { cursor = selected; selected = undefined }, blue, 'back')
      for (const detail of entry.details) row(detail)
      entry.actions.forEach((action, index) => {
        row(action.label, () => {
          if (action.dismiss) {
            items = items.filter(x => x.id !== entry.id)
            selected = undefined
          } else if (paste(action.draft) && options.afterPaste) {
            items = upsert(items, options.afterPaste(entry))
          }
        }, blue, index)
      })
    } else {
      for (const c of list)
        row((c.priority ? '? ' : '› ') + c.title, () => { selected = c.id; cursor = 0 }, orange, c.id)
      if (options.dismissAll && list.length > 1)
        row(options.dismissAll, () => { items = [] }, blue, -1)
    }
    const count = Math.max(1, stdout.rows - 1)
    buttons = rows.filter(r => r.run)
    if (keyboard) {
      // Track by item id so an incoming priority item cannot steal focus.
      const active = buttons.find(r => r.key === cursor) ?? buttons[0]
      cursor = active.key
      const index = rows.indexOf(active)
      offset = Math.max(index - count + 1, Math.min(index, offset))
      active.text = '▶ ' + active.text
      active.color += '\x1b[7m'
    }
    offset = Math.max(0, Math.min(offset, rows.length - count))
    const hint = rows.length > count ? ' · scroll for more' : ''
    const title = options.title + ' · ' + (list.length ? list.length + ' to review' : options.empty ?? 'Nothing to review')
    const help = keyboard ? '↑↓ move · Enter select · ← back · Esc close' : 'Ctrl+G'
    const header = expanded ? '▾ ' + (notice || help + ' · ' + title + hint) :
      list.length ? '▸ ' + title + ' · ' + help + ' · ' + list[0].title : title
    const visible = [{ text: header, run: () => { if (list.length) expand(!expanded) } }]
    if (expanded) visible.push(...rows.slice(offset, offset + count))
    actions = visible.map(r => r.run)
    // Disable wrapping so a wide glyph cannot move the next button's hit area.
    let out = '\x1b[?7l\x1b[2J'
    visible.forEach(({text, color}, i) => {
      const short = text.length >= stdout.columns ? text.slice(0, stdout.columns - 3) + '…' : text
      out += '\x1b[' + (i + 1) + ';1H ' + (color || '') + clean(short) + reset
    })
    stdout.write(out + '\x1b[?7h')
  }

  stdin.setRawMode(true)
  stdout.write('\x1b[?25l\x1b[?1000h\x1b[?1006h')
  stdout.on('resize', draw)
  // Bind only in the launcher's private tmux server. The control byte is
  // delivered to this pane, leaving the tool's own arrow keys and Enter untouched.
  const focus = 'select-pane -t ' + process.env.TMUX_PANE + ' ; send-keys -t ' + process.env.TMUX_PANE + ' C-g'
  tmux(['bind-key', 'u', focus])
  tmux(['bind-key', '-n', 'F6', focus])

  function keypress(key) {
    notice = ''
    if (key === '\x07' && !keyboard && open().length) {
      keyboard = true
      if (!expanded) expand(true)
      if (selected) cursor = 0
    } else if (!keyboard || ['\x07', '\x1b', '\x03'].includes(key)) {
      returnToHost()
      if (expanded) expand(false)
    } else if (key === 'A' || key === 'B') {
      const index = buttons.findIndex(r => r.key === cursor)
      cursor = buttons[(index + (key === 'A' ? -1 : 1) + buttons.length) % buttons.length].key
    } else if (key === 'D') {
      if (selected) {
        cursor = selected
        selected = undefined
      } else {
        returnToHost()
        expand(false)
      }
    } else if (key === '\r' || (key === 'C' && !selected)) {
      buttons.find(r => r.key === cursor)?.run()
    }
    draw()
  }

  function mouse(button, y) {
    notice = ''
    returnToHost()
    if (button === 64 || button === 65) offset += button === 64 ? -1 : 1
    if (button === 0 && actions[y - 1]) {
      offset = 0
      actions[y - 1]()
    }
    draw()
  }

  // Mouse reports and arrow sequences can be split across reads. Delay a lone
  // Escape briefly to distinguish it from the beginning of a terminal sequence.
  let pending = '', escapeTimer
  stdin.on('data', chunk => {
    clearTimeout(escapeTimer)
    pending += chunk.toString()
    while (pending) {
      const report = pending.match(/^\x1b\[<(\d+);\d+;(\d+)([Mm])/)
      const arrow = pending.match(/^\x1b(?:\[|O)([ABCD])/)
      if (report) {
        if (report[3] === 'M') mouse(Number(report[1]), Number(report[2]))
        pending = pending.slice(report[0].length)
      } else if (arrow) {
        keypress(arrow[1])
        pending = pending.slice(arrow[0].length)
      } else if (/^\x1b(?:O|\[(?:<[0-9;]*)?)?$/.test(pending) && pending.length < 40) {
        escapeTimer = setTimeout(() => {
          if (pending === '\x1b') keypress(pending)
          pending = ''
        }, 60)
        break
      } else {
        if ('\x07\x03\r\x1b'.includes(pending[0])) keypress(pending[0])
        pending = pending.slice(1)
      }
    }
  })
  createServer(stream => {
    stream.setEncoding('utf8')
    let size = 0
    let data = ''
    stream.setTimeout(1500, () => stream.destroy())
    stream.on('error', () => {})
    stream.on('data', bytes => {
      size += Buffer.byteLength(bytes)
      if (size > 16384) return stream.destroy()
      data += bytes
    })
    stream.on('end', () => {
      try {
        const next = options.onEvent?.(JSON.parse(data))
        if (!next) return
        const updated = upsert(items, next)
        // An update must not replace the action underneath a user's cursor.
        if (selected === next.id || (selected && !updated.some(row => row.id === selected))) {
          cursor = selected
          selected = undefined
        }
        items = updated
      } catch { return } // Ignore malformed or incomplete local events.
      notice = ''
      draw()
    })
  }).listen(socket, draw)
}
