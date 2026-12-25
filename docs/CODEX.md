# Using unasked in Codex CLI

![Clicking the Unasked panel under Codex, then a choice, then a button that drafts the correction.](../assets/demo-codex.gif)

In short: install it with the command below, open a new terminal, run `codex`, and trust the `unasked` hook in `/hooks`. You need Node.js 24 and tmux.

## What you see

Codex puts a numbered list in its reply, and the same choices open in a clickable panel below it. It marks uncertain choices with `?` and puts them first.

```text
Total net sales: $80

Choices
1. ? I subtracted $20 in refunds to show net sales. Gross sales were $100.
2. I excluded pending orders because payment hasn't cleared.
3. I excluded cancelled orders because the sales didn't go through.
```

Reply with something like `Change 1 to gross sales. Keep the rest.` Codex uses the conversation to interpret the numbers. You can also ask why it made a choice. If you requested an exact output format, Codex may leave the list out.

## Set up

With Codex CLI, Node.js 24 and tmux on your PATH, run this where you want to keep the folder:

```sh
git clone https://github.com/mrinalchaturvedi27/unasked.git && node unasked/codex/install.mjs
```

The installer adds the plugin and enables the clickable panel in your zsh or Bash startup file. Open a new terminal outside tmux and run `codex`. In Codex, open [`/hooks`](https://developers.openai.com/codex/hooks#review-and-trust-hooks) to review and trust the `unasked` UserPromptSubmit hook. To remove the plugin and shell setup, run `node codex/install.mjs --uninstall` from the checkout.

The hook adds instructions to each prompt. A local MCP tool records choices in the conversation. Neither component reads project data or maintains a separate history. The model can miss decisions or misinterpret a correction, especially after older messages leave context.

## Clickable panel for Codex

The setup covers `codex`, `codex resume` and `codex fork` in an interactive terminal outside tmux. Standalone commands such as `codex exec` and `codex --help` go directly to the CLI. A Bash login shell needs to load `~/.bashrc` from its login profile for the setup to apply there.

For an initial prompt or options before a subcommand, invoke the launcher directly. Substitute the path to your checkout and pass it your Codex arguments.

```sh
node ~/unasked/codex/interactive.mjs
```

Use `command codex` to start the CLI with the numbered list for one session. The launcher only applies to new sessions.

On Windows, run the launcher and Codex inside WSL. The launcher uses Node.js 24 and tmux (tested with 3.8a on macOS). It starts a private tmux session. Codex may show a warning about running in embedded mode because the launcher supplies a session-specific tool configuration.

When choices are available, press **Control+G** on Mac (⌃G) or **Ctrl+G** on Windows with WSL and tmux. Press it again to close the panel. **F6** and **Ctrl+B** followed by **u** still work as alternatives. Use **↑/↓** to move, **Enter** to select, **←** to go back and **Esc** to close the panel and return to Codex. Selecting **Instead** returns focus to the editable draft. Only a separate Enter in Codex submits it.

1. You can also click **Unasked** below Codex to expand the list. Click a choice for the reason and alternatives. Scroll for more rows.
2. **Keep** dismisses a choice locally. **Dismiss all** clears the panel.
3. With the Codex prompt open, click **Instead** to paste a correction at the cursor. **Something else** leaves the new value blank. Review the draft and press Enter yourself. The panel marks the choice **Draft inserted**. Use **Dismiss** to clear it or **Edit again** to insert another draft.

Only `log_choice` calls reach the panel. Codex can still list choices in prose without calling the tool. The panel holds the last 100 entries in memory for this launch, including across chat switches. It cannot see whether you submitted a draft, so dismiss reviewed choices manually. Exit Codex to close the panel. Detaching ends this private session. The `/unasked` counts are specific to Claude Code.

## Build your own Codex panel

The launcher uses [Foldpane](../foldpane/README.md), a standalone Node.js package in this checkout. [The adapter](../codex/panel.mjs) maps each logged decision to a panel item. To try the SDK without the plugin, run `node foldpane/examples/prompts.mjs` or `node foldpane/examples/review.mjs`. Both open a new Codex session.

## Privacy

The plugin makes no network requests of its own. Choices pass through the model and follow Codex's chat history settings.

This community project is independent of Anthropic and OpenAI. The demo replays a real session, sped up, with account details hidden.
