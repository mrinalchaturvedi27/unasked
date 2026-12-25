# Changelog

Versions follow [Semantic Versioning](https://semver.org).

## 1.0.0

First stable release.

- Collapsible panel under an AI command-line tool, with keyboard and mouse controls
- `launch()` to build your own panel, and `sendEvent()` to update it from a local MCP server (Codex only)
- `foldpane` command with two panels, `prompts` and `review`, for the tool you name (Codex by default)
- Drafts go only into the tool Foldpane started, never into a shell or an editor it opened
- Clear messages when tmux or the tool is missing
- Browser demo
