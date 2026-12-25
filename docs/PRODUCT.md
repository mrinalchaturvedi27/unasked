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

Later tests agreed: in 7 of 7 runs Claude repeated every logged choice in its reply, and in 4 of 4 runs without this add-on it listed the same assumptions unprompted.

So a list is not enough. This is only worth having if it is better than that paragraph in ways that matter:

- it stays visible when the reply has scrolled away
- it remembers what you have checked
- it corrects a choice with a click and Enter
- it is there every time, not only when Claude thinks to mention it

## How to tell if it works

Use it on real work for a few days, then run `/unasked`.

- **Changed** is the number that matters. Each one is a wrong assumption you caught. Two or three that you would have missed is a good result.
- **Never looked at** being most of them means the line is being ignored: too many, or too trivial.
- **Looked at** without **changed** means you read them and agreed, or did not care enough to press anything.
- **Kept** alone proves little. People press OK to clear a list.

Also note any wrong assumption that was **not** logged. The tool cannot count those.

## Decisions so far

- **Separate from agentwatch.** agentwatch is a Rust program that reads transcripts and aims at several agents. This needs no install beyond the add-on, and gives up the other agents.
- **Claude reports choices through a tool**, not by us guessing from its text. Guessing would add false ones.
- **The tool skips the permission prompt.** It only adds a line to this add-on's own list.
- **The line covers the newest message only**, so it does not become permanent clutter.
- **Change it never sends anything.** Only you know what you want instead.
- **The list replaces the paragraph.** Where the list is drawn, Claude is told not to describe logged choices again in its reply. It still says what is wrong or missing. Where nothing draws the list, the reply carries them as before.
- **A logged choice is one quiet line in the chat**, not the tool's raw fields.
- **Claude's other options are buttons.** They draft the whole correction, and still send nothing.
- **A correction is not moving on.** The request's other unchecked choices stay above the box while one is being corrected.
- **An opened choice is shown alone.** The space above the input box is about 8 rows in a small terminal. With the whole list kept open, a choice's buttons were up to 12 rows out of view; alone, at most 2.
- **A choice is drawn in one place at a time**: above the box while it is current, under its message afterwards.
- **Claude says which choices it doubted**, in words on the row, and those come first. The earlier "affects your results" mark was true for 28 of 29 choices, so it said nothing.
- **Choices live with the chat**, so resuming brings them back. At most 100 are kept per chat.

## Next, in order

1. Use it for a few days (above). Nothing below matters if this fails.
2. Tune `hooks/instructions.ts` from what was trivial and what was missed.
3. Find a way to catch changes of meaning in rewritten text. Telling Claude to compare its result with the original gave 0 slips in 6 runs against 2 in 8 without, which is within chance, and cost about a fifth more tokens. It needs a larger test before it goes in.
4. Keep the line when a message is typed while Claude is still working.
5. Then share it: make a GitHub repository, after which others install it with `/plugin install unasked --marketplace <owner>/<repo>`.
