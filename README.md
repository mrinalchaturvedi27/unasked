![The same request in Claude Code, then in Codex CLI. Each writes a sales report and lists the choices it made without asking, such as leaving out pending orders or refunds. One click drafts a correction.](assets/demo.gif)

<h1><img src="assets/wordmark.png" alt="unasked" width="320"></h1>

**Catch the choices your AI made without asking you.** For Claude Code and Codex CLI.

[![CI](https://github.com/mrinalchaturvedi27/unasked/actions/workflows/ci.yml/badge.svg)](https://github.com/mrinalchaturvedi27/unasked/actions/workflows/ci.yml) [![MIT licence](https://img.shields.io/badge/licence-MIT-blue)](LICENSE)

You ask for a sales report. Your AI quietly leaves out refunds. `unasked` shows you that choice, and one click drafts the correction.

**[Try it in your browser](https://mrinalchaturvedi27.github.io/unasked/demo/)**

## Install

**Claude Code**

```sh
claude plugin install unasked --marketplace mrinalchaturvedi27/unasked
```

**Codex CLI**

```sh
git clone https://github.com/mrinalchaturvedi27/unasked.git && node unasked/codex/install.mjs
```

Then follow the short guide for [Claude Code](docs/CLAUDE_CODE.md) or [Codex CLI](docs/CODEX.md).

## Docs

[Why it exists](docs/PRODUCT.md) · [How it works](docs/HOW_IT_WORKS.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

[MIT licensed](LICENSE). Demo photo by [Francesco Ungaro](https://www.pexels.com/photo/1525041/).
