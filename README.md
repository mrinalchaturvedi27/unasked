# unasked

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
- **It works in Claude Code only.** The buttons were tested in the terminal version; the desktop and mobile apps are untested.
- **It uses tokens and time.** Every request carries about 300 words of instructions, and each logged choice is an extra tool call. On a small report task with six choices, replies took about half as many output tokens again and about ten seconds longer.
- **Changes of meaning in rewritten text can go unlogged.** In tests, Claude sometimes turned "may slip" into "slips" while shortening notes, and logged nothing.
- **Claude sometimes logs two decisions as one**, such as "I left out refunded, pending and cancelled orders". Use "something else" to change one half.
- **A message you type while Claude is still working** takes the line away early. The choices stay under the earlier message.
- **In a short terminal window** (about 24 rows) the "Question" line is left out, and a choice with three or more other options can still need a scroll to reach its last buttons.
- **Where no list is drawn** (`claude -p`, the SDK), Claude describes its choices in the reply as usual.

## Privacy

It makes no network requests of its own and reads no files. Choices are saved in the chat's own transcript, on your computer. Only four counts (logged, looked at, kept, changed) are kept across chats. Like the rest of a chat, choices pass through Claude itself.

## More

- [docs/PRODUCT.md](docs/PRODUCT.md): the idea, how it differs from what exists, and how to tell if it is worth it
- [docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md): the code
- [CLAUDE.md](CLAUDE.md): rules for coding agents working here

MIT licensed.
