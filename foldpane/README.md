![Pressing Ctrl+G opens a panel under Codex. Choosing a prompt puts it in the input box, ready to edit.](assets/demo.gif)

# Foldpane

**Put clickable buttons under your AI coding CLI that write your next prompt.**

[![CI](https://github.com/mrinalchaturvedi27/foldpane/actions/workflows/ci.yml/badge.svg)](https://github.com/mrinalchaturvedi27/foldpane/actions/workflows/ci.yml) [![MIT licence](https://img.shields.io/badge/licence-MIT-blue)](LICENSE)

```sh
npx github:mrinalchaturvedi27/foldpane claude   # or codex
```

**[Try it in your browser](https://mrinalchaturvedi27.github.io/foldpane/demo/)** without installing anything.

You need Node.js 24, tmux 3.3 or newer and your AI tool on your PATH. Start it outside tmux. The automated tests run on macOS and Linux. Windows users would need to run everything inside WSL, which is untested.

| Tool | Status |
| --- | --- |
| Claude Code | Works. Checked on macOS with 2.1.358 |
| Codex CLI | Works. Checked on macOS with 0.180.0 |
| Others | Untested. Any tool that supports bracketed paste should work. [Tell us how it went](https://github.com/mrinalchaturvedi27/foldpane/discussions). |

## Use it

Press **Ctrl+G**, **Enter**, **Enter**. The first action puts a debugging prompt in your tool's input box. Edit it or clear it. Nothing is sent until you press Enter there.

| Control | Effect |
| --- | --- |
| Ctrl+G | Open or close when items are available |
| ↑ / ↓ | Move between buttons |
| Enter | Open an item or select an action |
| ← / Esc | Go back / return to the tool |
| Mouse click / wheel | Select / scroll |

F6 and Ctrl+B followed by u also focus the panel. While the panel has items, Ctrl+G opens it instead of doing what it normally does in your tool. Exit the tool to end the session. Detaching ends this private session too.

For a second panel, run `npx github:mrinalchaturvedi27/foldpane review claude` from a Git working tree. It lists up to 100 changed tracked paths below the working directory at startup. It skips paths whose quoted length exceeds 480 characters. It leaves the index alone. Marking a path reviewed only hides the row in this session.

## Build a panel

In your own project, run `npm install github:mrinalchaturvedi27/foldpane`. Save this as `review.mjs` and run `node review.mjs`.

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

This opens Codex. To open another tool, add `command: 'claude'`. Arguments for the tool go in a second parameter: `launch(options, ['--continue'])`.

Call `launch` once at the top level of an executable Node module. The launcher starts the same module again in the panel pane. Keep data collection inside `items()` or `onEvent()` so it runs only there. Panel code runs with your local permissions. Review third-party code before running it.

## Receive live events

This part works only with Codex for now, because each tool takes server settings in its own format.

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

- Foldpane runs your installed tool in a private tmux session.
- This is a separate pane. It cannot read the tool's conversation, detect a sent draft, or guarantee the prompt is focused. Close dialogs before selecting a draft.
- Drafts use bracketed paste at the current cursor. Control characters and line breaks become spaces. Foldpane never presses Enter for you. It refuses to insert a draft into a shell or into a program your tool has opened, such as an editor. With tmux 3.7 or newer it also refuses if your tool does not support bracketed paste. Older versions can't report that, so such a tool would receive the draft as plain typing, still without Enter. Review all draft text before sending.
- Panel state lives in memory. The SDK uses local sockets and makes no external network requests. Your AI tool and your own server can use their normal connections.
- Long labels can be clipped. The current launcher supports one panel per session.

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md) to set up, run the tests and send a pull request. Changes are listed in [CHANGELOG.md](CHANGELOG.md). Foldpane has no runtime dependencies and no build step.

MIT licensed. This community project is independent of Anthropic and OpenAI.
