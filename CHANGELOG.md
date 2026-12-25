# Changelog

Versions follow [Semantic Versioning](https://semver.org).

## 1.0.0

First public release.

**Claude Code**

- One line above the input box shows the choices Claude made without asking, with the ones it doubted first
- Each choice opens to its reason, with buttons to keep it or draft a correction. Nothing is sent for you
- Older choices stay under the message they were made for, and come back when you resume the chat
- `/unasked` counts how many choices were logged, looked at, changed and kept

**Codex CLI**

- A numbered list of choices in the reply
- A clickable panel under Codex, which needs Node.js 24 and tmux
