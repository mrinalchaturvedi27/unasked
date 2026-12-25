# unasked

Available for [Claude Code](#claude-code) and [Codex CLI](#codex-cli). Each CLI picks its own hooks from the same folder.

## Codex CLI

Codex puts a numbered list in its reply. It marks uncertain choices with `?` and puts them first.

```text
Total net sales: $80

Choices
1. ? I subtracted $20 in refunds to show net sales. Gross sales were $100.
2. I excluded pending orders because payment hasn't cleared.
3. I excluded cancelled orders because the sales didn't go through.
```

Reply with something like `Change 1 to gross sales. Keep the rest.` Codex uses the conversation to interpret the numbers. You can also ask why it made a choice. If you requested an exact output format, Codex may leave the list out.

With Codex CLI, Node.js 24 and tmux on your PATH, run this from the checkout (tested with Codex CLI 0.180.0).

```bash
node codex/install.mjs
```

The installer adds the plugin and enables the clickable panel in your zsh or Bash startup file. Open a new terminal outside tmux and run `codex`. In Codex, open [`/hooks`](https://developers.openai.com/codex/hooks#review-and-trust-hooks) to review and trust the `unasked` UserPromptSubmit hook. To remove the plugin and shell setup, run `node codex/install.mjs --uninstall` from the checkout.

The hook adds instructions to each prompt. A local MCP tool records choices in the conversation. Neither component reads project data or maintains a separate history. The model can miss decisions or misinterpret a correction, especially after older messages leave context.

### Clickable panel for Codex

The setup covers `codex`, `codex resume` and `codex fork` in an interactive terminal outside tmux. Standalone commands such as `codex exec` and `codex --help` go directly to the CLI. A Bash login shell needs to load `~/.bashrc` from its login profile for the setup to apply there.

For an initial prompt or options before a subcommand, invoke the launcher directly. Substitute the path to your checkout and pass it your Codex arguments.

```sh
node ~/Developer/unasked/codex/interactive.mjs
```

Use `command codex` to start the CLI with the numbered list for one session. The launcher only applies to new sessions.

On Windows, run the launcher and Codex inside WSL. The launcher uses Node.js 24 and tmux (tested with 3.8a on macOS). It starts a private tmux session. Codex may show a warning about running in embedded mode because the launcher supplies a session-specific tool configuration.

When choices are available, press **Control+G** on Mac (⌃G) or **Ctrl+G** on Windows with WSL and tmux. Press it again to close the panel. **F6** and **Ctrl+B** followed by **u** still work as alternatives. Use **↑/↓** to move, **Enter** to select, **←** to go back and **Esc** to close the panel and return to Codex. Selecting **Instead** returns focus to the editable draft. Only a separate Enter in Codex submits it.

1. You can also click **Unasked** below Codex to expand the list. Click a choice for the reason and alternatives. Scroll for more rows.
2. **Keep** dismisses a choice locally. **Dismiss all** clears the panel.
3. With the Codex prompt open, click **Instead** to paste a correction at the cursor. **Something else** leaves the new value blank. Review the draft and press Enter yourself. The panel marks the choice **Draft inserted**. Use **Dismiss** to clear it or **Edit again** to insert another draft.

Only `log_choice` calls reach the panel. Codex can still list choices in prose without calling the tool. The panel holds the last 100 entries in memory for this launch, including across chat switches. It cannot see whether you submitted a draft, so dismiss reviewed choices manually. Exit Codex to close the panel. Detaching ends this private session. The `/unasked` counts are specific to Claude Code.

## Claude Code

**Permissions control what Claude can do. This shows what Claude assumed.**

When you ask Claude Code for something, you never spell out every detail, so Claude fills the gaps with its own choices. Usually you never hear about them. `unasked` puts them in one clickable line above your input box, so you can catch the wrong ones.

```
▸ I made 2 choices without asking you · I left refunds out of the totals
```

Click it to see the list. Choices Claude was unsure about come first and say so:

```
▾ I made 2 choices without asking you · not sure about 1
  ▸ ? not sure · I left refunds out of the totals
  ▸ ? I grouped sales by month
  [ Keep all ]
```

Click a choice to see it alone, with its reason and buttons:

```
▾ Choice 1 of 2 · back to the list
  ▾ ? not sure · I left refunds out of the totals
      Question: Do refunded sales count towards the total?
      Why: Refunded money went back, so counting it would overstate sales.
      [ OK, keep it ] [ Instead: count every row ]
      [ Instead: show refunds separately ] [ Instead: something else ]
```

In the chat itself each one is a single quiet line (`Noted: I left refunds out of the totals`), and Claude's reply does not describe them again.

### Install

You need Claude Code with support for mods (function hooks). It was built and tested on 2.1.358. Nothing else is required.

From this folder, in a terminal:

```bash
claude plugin marketplace add ~/Developer/unasked
claude plugin install unasked@unasked
```

Then start a new chat. To try it in one chat without installing it:

```bash
claude --plugin-dir ~/Developer/unasked
```

To remove it: `claude plugin uninstall unasked@unasked`.

### Use

1. Ask Claude for things as usual.
2. Look above the input box. No line means there is nothing to check.
3. Click the line, then a choice, to see the reason. Click the top line again to go back to the list.
4. Press a button:
   - **OK, keep it**: you agree. It is checked off, and the line goes when all are done.
   - **Instead: …**: one button for each other option Claude considered. It puts the whole correction in your input box, for example `You chose: "…" Instead, I want: count every row`. Press Enter to send it. Nothing is sent before that.
   - **Instead: something else**: puts `You chose: "…" Instead, I want: ` in your input box. Finish the sentence and press Enter.
   - **Keep all**: shown when more than one is unchecked.

The line above the box covers your newest message only. Sending a correction does not count as moving on: the other choices for that request stay above the box until you send something else. Older choices stay under the message they were made for. A choice is never shown in both places at once: the line under a message appears once the line above the box has let go of it.

| Mark | Meaning |
|---|---|
| `?` (orange) | Not checked yet |
| `✓` | You kept it |
| `↻` | You asked for something else |

`/unasked` shows how many choices were logged, looked at, changed, kept and never looked at. Opening a list counts as looking at what is in it.

## What it does not do

- **It does not catch everything.** Claude has to notice that it made a choice. If it doesn't, nothing is shown. An empty line is not proof that nothing was assumed.
- **It tells you afterwards.** It does not block or undo anything. Permission prompts and Claude's own questions still do their jobs.
- **The reason is Claude's own account**, and can be incomplete.
- **The buttons are specific to Claude Code.** They were tested in the terminal version. The desktop and mobile apps are untested.
- **It uses tokens and time.** Every request carries about 300 words of instructions, and each logged choice is an extra tool call. On a small report task with six choices, replies took about half as many output tokens again and about ten seconds longer.
- **Changes of meaning in rewritten text can go unlogged.** In tests, Claude sometimes turned "may slip" into "slips" while shortening notes, and logged nothing.
- **Claude sometimes logs two decisions as one**, such as "I left out refunded, pending and cancelled orders". Use "something else" to change one half.
- **A message you type while Claude is still working** takes the line away early. The choices stay under the earlier message.
- **In a short terminal window** (about 24 rows) the "Question" line is left out, and a choice with three or more other options can still need a scroll to reach its last buttons.
- **Where no list is drawn** (`claude -p`, the SDK), Claude describes its choices in the reply as usual.

## Privacy

The plugin makes no network requests of its own. Choices pass through the model and follow your CLI's chat history settings. Claude Code also keeps four counts across chats (logged, looked at, kept, changed).

## More

- [docs/PRODUCT.md](docs/PRODUCT.md): the idea, how it differs from what exists, and how to tell if it is worth it
- [docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md): the code
- [CLAUDE.md](CLAUDE.md): rules for coding agents working here

MIT licensed.

## Build your own Codex panel

The launcher uses [Foldpane](foldpane/README.md), a standalone Node.js package in this checkout. [The adapter](codex/panel.mjs) maps each logged decision to a panel item. To try the SDK without the plugin, run `node foldpane/examples/prompts.mjs` or `node foldpane/examples/review.mjs`. Both open a new Codex session.
