# The idea

## Problem

A request leaves details out, and the agent decides them. A person sees the finished work, not the decisions inside it. "Make a sales report" becomes a report without refunds, and nobody finds out until the number is questioned.

## What already exists

| | Asks about | Stops the work? |
|---|---|---|
| Permission prompt | Whether an action is allowed | Yes |
| Claude's question | Something Claude knows it is unsure about | Yes |
| **unasked** | Something Claude already decided for you | No |

Approving an edit to `report.py` approves the edit. It does not tell you the new code leaves out refunds.

Asking about every small choice would be unbearable. Saying nothing hides them. This is the option in between: Claude keeps working, and you check its choices when you like.

## The strongest objection

Claude can list its assumptions at the end of a reply, for free, and often does. In our first real test it logged three choices **and** described the same three in its reply.

So a list is not enough. This is only worth having if it is better than that paragraph in ways that matter:

- it stays visible when the reply has scrolled away
- it remembers what you have checked
- it corrects a choice in one click
- it is there every time, not only when Claude thinks to mention it

## How to tell if it works

Use it on real work for a few days, then run `/unasked`.

- **Changed** is the number that matters. Each one is a wrong assumption you caught. Two or three that you would have missed is a good result.
- **Never checked** being most of them means the line is being ignored: too many, or too trivial.
- **Kept** alone proves little. People press OK to clear a list.

Also note any wrong assumption that was **not** logged. The tool cannot count those.

## Decisions so far

- **Separate from agentwatch.** agentwatch is a Rust program that reads transcripts and aims at several agents. This needs no install beyond the add-on, and gives up the other agents.
- **Claude reports choices through a tool**, not by us guessing from its text. Guessing would add false ones.
- **The tool skips the permission prompt.** It only adds a line to this add-on's own list.
- **The line covers the newest message only**, so it does not become permanent clutter.
- **Change it never sends anything.** Only you know what you want instead.
- **Choices live with the chat**, so resuming brings them back. At most 100 are kept per chat.

## Next, in order

1. Use it for a few days (above). Nothing below matters if this fails.
2. Tune `hooks/instructions.ts` from what was trivial and what was missed.
3. Decide whether Claude should stop repeating logged choices in its reply.
4. Then share it: make a GitHub repository, after which others install it with `/plugin install unasked --marketplace <owner>/<repo>`.
