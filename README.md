# unasked

**Permissions control what Claude can do. This shows what Claude assumed.**

When you ask Claude Code for something, you never spell out every detail, so Claude fills the gaps with its own choices. Usually you never hear about them. `unasked` puts them in one clickable line above your input box, so you can catch the wrong ones.

```
▸ I made 2 choices without asking you · I left refunds out of the totals
```

Click it, then click a choice:

```
▾ I made 2 choices without asking you
  ▸ ? I grouped sales by month
  ▾ ? I left refunds out of the totals
      Question: Do refunded sales count towards the total?
      Why: Refunded money went back, so counting it would overstate sales.
      Other options: count every row, show refunds separately
      This affects your results.
      [ OK, keep it ]  [ Change it ]
```

## Install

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

## Use

1. Ask Claude for things as usual.
2. Look above the input box. No line means there is nothing to check.
3. Click the line, then a choice, to see the reason.
4. Press a button:
   - **OK, keep it**: you agree. It is checked off, and the line goes when all are done.
   - **Change it**: puts `You chose: "…" Instead, I want: ` in your input box. Finish the sentence and press Enter. Nothing is sent before that.
   - **Keep all**: shown when more than one is unchecked.

The line above the box covers your newest message only. Older choices stay under the message they were made for.

| Mark | Meaning |
|---|---|
| `?` (orange) | Not checked yet |
| `✓` | You kept it |
| `↻` | You asked for something else |

`/unasked` shows how many choices were logged, kept, changed and never checked.

## What it does not do

- **It does not catch everything.** Claude has to notice that it made a choice. If it doesn't, nothing is shown. An empty line is not proof that nothing was assumed.
- **It tells you afterwards.** It does not block or undo anything. Permission prompts and Claude's own questions still do their jobs.
- **The reason is Claude's own account**, and can be incomplete.
- **It works in Claude Code only.** The buttons were tested in the terminal version; the desktop and mobile apps are untested.
- **It uses some tokens.** Every request carries about 300 words of instructions, and each logged choice is an extra tool call.

## Privacy

It makes no network requests of its own and reads no files. Choices are saved in the chat's own transcript, on your computer. Only three counts (logged, kept, changed) are kept across chats. Like the rest of a chat, choices pass through Claude itself.

## More

- [docs/PRODUCT.md](docs/PRODUCT.md): the idea, how it differs from what exists, and how to tell if it is worth it
- [docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md): the code
- [CLAUDE.md](CLAUDE.md): rules for coding agents working here

MIT licensed.
