![The same request in Claude Code, then in Codex CLI. Each writes a sales report and lists the choices it made without asking, such as leaving out pending orders or refunds. One click drafts a correction.](assets/demo.gif)

<h1><img src="assets/wordmark.png" alt="unasked" width="320"></h1>

**Catch the choices your AI made without asking you.** For Claude Code and Codex CLI.

[![CI](https://github.com/mrinalchaturvedi27/unasked/actions/workflows/ci.yml/badge.svg)](https://github.com/mrinalchaturvedi27/unasked/actions/workflows/ci.yml) [![MIT licence](https://img.shields.io/badge/licence-MIT-blue)](LICENSE)

When you ask an AI for something, you never spell out every detail, so it fills the gaps itself. You ask for a sales report, it leaves out refunds, and nobody notices until the number is questioned.

`unasked` lists those choices next to your input box while the AI keeps working:

```
▾ I made 2 choices without asking you · not sure about 1
  ▸ ? not sure · I left refunds out of the totals
  ▸ ? I grouped sales by month
  [ Keep all ]
```

**[Try it in your browser](https://mrinalchaturvedi27.github.io/unasked/demo/)** without installing anything.

## Install

**Claude Code** (needs support for mods, tested on 2.1.358)

```sh
claude plugin install unasked --marketplace mrinalchaturvedi27/unasked
```

Start a new chat. To click with the mouse, turn on `/tui fullscreen`.

**Codex CLI** (needs Node.js 24 and tmux, tested on 0.180.0)

```sh
git clone https://github.com/mrinalchaturvedi27/unasked.git && node unasked/codex/install.mjs
```

Open a new terminal, run `codex`, and trust the `unasked` hook in `/hooks`.

## Use

1. Ask for things as usual. If the AI made choices for you, they show up by your input box, with the ones it doubted first.
2. Open a choice to see the reason and the other options.
3. Keep it, or click what you want instead. That drafts the correction, and nothing is sent until you press Enter.

More in the guides for [Claude Code](docs/CLAUDE_CODE.md) and [Codex CLI](docs/CODEX.md).

## Limits

- The AI has to notice that it made a choice, so an empty list is not proof that nothing was assumed.
- It tells you afterwards. It does not block or undo anything.
- Each request uses some extra tokens and time.

It makes no network requests of its own.

## More

[How it works](docs/HOW_IT_WORKS.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

[MIT licensed](LICENSE). Independent of Anthropic and OpenAI. The demos replay real sessions, sped up. Photo by [Francesco Ungaro](https://www.pexels.com/photo/1525041/).
