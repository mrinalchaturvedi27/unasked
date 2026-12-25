# Foldpane

Build a collapsible terminal panel with keyboard and mouse controls. A user can inspect an item, dismiss it or insert an editable draft. The user decides when to send it.

```text
› Ask Codex to do anything
────────────────────────────────────────────────────────
▾ ↑↓ move · Enter select · ← back · Esc close
  ‹ Back    Reproduce a bug
  Start with the smallest failing case.
  ▶ Investigate
  Write a test
```

Foldpane currently supports Codex CLI as its only host. It runs your installed CLI in a private tmux session. It needs Node.js 24, tmux and a working Codex CLI on PATH. It has no npm dependencies or build step. The launcher was tested on macOS. Windows users would need to run all three tools inside WSL. WSL is untested.

## Try it

From a checkout of this package, outside tmux, run

```sh
node examples/prompts.mjs
```

Press **Ctrl+G**, **Enter**, **Enter**. The first action inserts a debugging prompt. Edit it or clear it in Codex. You can try this without sending a model request.

| Control | Effect |
| --- | --- |
| Ctrl+G | Open or close when items are available |
| ↑ / ↓ | Move between buttons |
| Enter | Open an item or select an action |
| ← / Esc | Go back / return to Codex |
| Mouse click / wheel | Select / scroll |

F6 and Ctrl+B followed by u also focus the panel. Exit Codex to end the session. Detaching ends this private session too.

For a second example, run `node /path/to/foldpane/examples/review.mjs` from a Git working tree. It lists up to 100 changed tracked paths below the working directory at startup. It skips paths whose quoted length exceeds 480 characters. It leaves the index alone. Marking a path reviewed only hides the row in this session.

## Build a panel

From the package checkout, run `npm pack`. In your own project, install the resulting archive with `npm install /path/to/foldpane-0.1.0.tgz`. Save this as `review.mjs` and run `node review.mjs`.

```js
import { launch } from 'foldpane'

launch({
  title: 'Release checklist',
  items: () => [{
    id: 'tests',
    title: 'Check the release candidate',
    details: ['Review test coverage before tagging.'],
    actions: [
      { label: 'Review coverage', draft: 'Find untested changes in the release candidate.' },
      { label: 'Already reviewed', dismiss: true },
    ],
  }],
})
```

Call `launch` once at the top level of an executable Node module. The launcher starts the same module again in the panel pane. Keep data collection inside `items()` or `onEvent()` so it runs only there. Panel code runs with your local permissions. Review third-party code before running it.

## Receive live events

To connect a local Node MCP server, configure its entry point on launch. The launcher supplies a session-local server override. Codex can show an embedded-mode warning for this. Choose a unique server name unless you intend to override a server for this run.

```js
import { launch } from 'foldpane'

launch({
  title: 'Test failures',
  server: { name: 'test_report', entry: new URL('./server.mjs', import.meta.url) },
  onEvent(event) {
    if (typeof event?.name !== 'string') return
    return {
      id: event.name,
      title: event.name,
      priority: true,
      actions: [
        { label: 'Investigate', draft: 'Investigate this failing test: ' + JSON.stringify(event.name) },
        { label: 'Dismiss', dismiss: true },
      ],
    }
  },
})
```

Inside the server's existing tool handler, call `sendEvent(process.argv[2], { name: failingTestName })` after importing `sendEvent` from `foldpane`. Keep stdout for MCP. The second argument after the Node executable is a private Unix socket path. Each event carries up to 16 KiB of JSON. Delivery is best effort. Missing panels are ignored. The SDK does not implement the MCP protocol for your server.

See [index.d.ts](index.d.ts) for the full API. A repeated id updates the existing row. Priority rows appear first. The panel retains up to 100 rows across chat switches until exit. Each entry accepts up to eight detail lines and twelve actions. Give each action a label and either a draft or `dismiss: true`. A panel may also provide `empty` and `dismissAll` labels.

## Limits

- This is a separate pane. It cannot read Codex's active conversation, detect a sent draft, or guarantee the prompt is focused. Close dialogs before selecting a draft.
- Drafts use bracketed paste at the current cursor. Control characters and line breaks become spaces. The SDK never synthesizes Enter into Codex. Review all draft text before sending.
- Panel state lives in memory. The SDK uses local sockets and makes no external network requests. Codex and your own server can use their normal connections.
- Long labels can be clipped. The current launcher supports one panel per session.

## Development

Run `npm test` with Node 24, Git and tmux. The tests use disposable terminals and Git data. No login or live model is required. For feedback, include your OS, terminal, tmux and Codex versions, and which interaction failed. Remove private prompts and project data first.

MIT licensed. This community project is independent of OpenAI.
