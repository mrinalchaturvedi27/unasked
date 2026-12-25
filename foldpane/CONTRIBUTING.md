# Contributing

New here? Start with a [good first issue](https://github.com/mrinalchaturvedi27/foldpane/labels/good%20first%20issue). Comment on it so nobody does the same work twice. For anything larger, open an issue before writing code.

## Set up

You need Node.js 24, Git and tmux. You don't need an AI tool or an account to run the tests.

```sh
git clone https://github.com/mrinalchaturvedi27/foldpane.git
cd foldpane
npm install
npm test
```

To try your changes for real, run `node cli.mjs claude` or `node cli.mjs codex` outside tmux. For the browser demo, run `npx http-server` and open `/demo/`.

## Where things are

| Path | Holds |
| --- | --- |
| `index.mjs` | `launch()` and `sendEvent()` |
| `src/terminal.mjs` | Drawing, keyboard, mouse and drafts |
| `src/items.mjs` | Checking and cleaning panel items |
| `cli.mjs`, `examples/` | The `foldpane` command and its panels |
| `demo/` | The browser demo, which runs `src/terminal.mjs` |
| `test/` | Tests that run in disposable terminals |

## Before you open a pull request

```sh
npm test
npm run lint
npm run types
```

CI runs the same checks on Linux and macOS.

- Add a test when you change behaviour, and update the README if people will notice the change.
- Keep the package free of runtime dependencies.
- Never send anything to the AI tool on the user's behalf. Drafts wait for the user to press Enter.
- Keep each pull request to one change, and say what you tested by hand.
