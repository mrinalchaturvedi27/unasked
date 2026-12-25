![The same request in Claude Code, then in Codex CLI. Each writes a sales report and lists the choices it made without asking, such as leaving out pending orders or refunds. One click drafts a correction.](assets/demo.gif)

<h1><img src="assets/wordmark.png" alt="unasked" width="320"></h1>

**Catch the choices your AI made without asking you.** For Claude Code and Codex CLI.

[![CI](https://github.com/mrinalchaturvedi27/unasked/actions/workflows/ci.yml/badge.svg)](https://github.com/mrinalchaturvedi27/unasked/actions/workflows/ci.yml) [![MIT licence](https://img.shields.io/badge/licence-MIT-blue)](LICENSE)

```sh
# Claude Code
claude plugin install unasked --marketplace mrinalchaturvedi27/unasked

# Codex CLI
git clone https://github.com/mrinalchaturvedi27/unasked.git && node unasked/codex/install.mjs
```

**[Try it in your browser](https://mrinalchaturvedi27.github.io/unasked/demo/)** without installing anything.

You ask for a sales report. Your AI quietly leaves out refunds, and nobody notices until the number is questioned. `unasked` shows you choices like that while you can still change them.

1. **Ask** for things as usual.
2. **Look** at the list by your input box. Choices the AI doubted come first.
3. **Keep** a choice, or click what you want instead and press Enter. Nothing is sent for you.

## Set up

| | Needs | After installing |
|---|---|---|
| **Claude Code** | A version with support for mods, tested on 2.1.358 | Start a new chat. To click, turn on `/tui fullscreen`, or press Ctrl+X then Tab |
| **Codex CLI** | Node.js 24 and tmux, tested on 0.180.0 | Open a new terminal, run `codex`, and trust the hook in `/hooks` |

Full guides: [Claude Code](docs/CLAUDE_CODE.md) · [Codex CLI](docs/CODEX.md)

## Good to know

- It can miss things. The AI has to notice that it made a choice, so an empty list is not proof.
- It tells you afterwards. It does not block or undo anything.
- It uses some extra tokens and time on each request.
- It makes no network requests of its own.

## More

[Why it exists](docs/PRODUCT.md) · [How it works](docs/HOW_IT_WORKS.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

MIT licensed. Independent of Anthropic and OpenAI. The demos replay real sessions, sped up, over a [photo by Francesco Ungaro](https://www.pexels.com/photo/1525041/).
