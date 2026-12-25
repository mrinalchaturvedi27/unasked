// Runs the real panel code (../src/terminal.mjs) in a browser. Only the parts
// around it are stand-ins: tmux, the local socket, the terminal and the AI tool.
import { mount } from '../src/terminal.mjs'

const panel = document.querySelector('#panel')
const prompt = document.querySelector('#prompt')
const status = document.querySelector('#status')
const buffers = new Map()
let send = () => {}

const stdout = {
  rows: 1,
  columns: 80,
  on(event, listener) { if (event === 'resize') this.resized = listener },
  write: paint,
}
const stdin = { setRawMode() {}, on(event, listener) { if (event === 'data') send = listener } }

// The example reads its arguments before it calls launch().
globalThis.process = { stdin, stdout, argv: [], env: { TMUX_PANE: '%1' } }

const colors = { '38;5;208': 'orange', 96: 'blue', 7: 'inverse' }

// Understands only the sequences the panel writes.
function paint(output) {
  if (!output.includes('\x1b[2J')) return
  const rows = output.split(/\x1b\[\d+;1H/).slice(1).map(text => {
    const row = document.createElement('div')
    row.className = 'row'
    let classes = []
    for (const part of text.split(/(\x1b\[[?\d;]*[a-zA-Z])/)) {
      const style = part.match(/^\x1b\[([\d;]*)m$/)?.[1]
      if (style === '0') classes = []
      else if (style) classes.push(colors[style])
      else if (part && !part.startsWith('\x1b')) {
        const span = document.createElement('span')
        span.className = classes.join(' ')
        span.textContent = part
        row.append(span)
      }
    }
    return row
  })
  panel.replaceChildren(...rows)
  panel.style.setProperty('--rows', stdout.rows)
}

function insert(draft) {
  prompt.setRangeText(draft, prompt.selectionStart, prompt.selectionEnd, 'end')
  status.textContent = 'Draft inserted. Nothing is sent until you press Enter.'
}

export function spawnSync(command, args, { input } = {}) {
  if (command === 'ps') return { status: 0, stdout: '1\n' }
  const [name] = args
  const value = flag => args[args.indexOf(flag) + 1]
  if (name === 'display-message') return { status: 0, stdout: '0:1:1:demo\n' }
  if (name === 'load-buffer') buffers.set(value('-b'), input)
  if (name === 'paste-buffer') insert(buffers.get(value('-b')))
  if (name === 'select-pane') prompt.focus()
  if (name === 'resize-pane') stdout.rows = Number(value('-y'))
  return { status: 0, stdout: '' }
}
export const createServer = () => ({ listen: (_socket, ready) => ready() })
export const randomUUID = () => String(Math.random())

export function launch(options) {
  measure()
  mount(options, '', '%0')
  prompt.focus()
}

function measure() {
  const probe = document.createElement('span')
  probe.textContent = 'x'.repeat(100)
  probe.style.position = 'absolute'
  panel.append(probe)
  stdout.columns = Math.max(20, Math.floor(panel.clientWidth / (probe.offsetWidth / 100)))
  probe.remove()
}
addEventListener('resize', () => { measure(); stdout.resized?.() })

function togglePanel() {
  panel.focus()
  send('\x07')
}
const keys = { ArrowUp: '\x1b[A', ArrowDown: '\x1b[B', ArrowRight: '\x1b[C', ArrowLeft: '\x1b[D', Enter: '\r', Escape: '\x1b' }
document.addEventListener('keydown', event => {
  if ((event.ctrlKey && event.key.toLowerCase() === 'g') || event.key === 'F6') {
    event.preventDefault()
    togglePanel()
  } else if (document.activeElement === panel && keys[event.key]) {
    event.preventDefault()
    send(keys[event.key])
  } else if (document.activeElement === prompt && event.key === 'Enter') {
    event.preventDefault()
    if (prompt.value.trim()) status.textContent = 'In a real session, your AI tool would start on this now. The demo stops here.'
  }
})
prompt.addEventListener('input', () => { status.textContent = '' })
document.querySelector('#toggle').addEventListener('click', togglePanel)

// Keep focus where the panel code puts it instead of on the clicked row.
panel.addEventListener('mousedown', event => event.preventDefault())
panel.addEventListener('click', event => {
  const row = [...panel.children].indexOf(event.target.closest('.row')) + 1
  if (row) send('\x1b[<0;1;' + row + 'M')
})
panel.addEventListener('wheel', event => {
  event.preventDefault()
  send('\x1b[<' + (event.deltaY < 0 ? 64 : 65) + ';1;1M')
}, { passive: false })
