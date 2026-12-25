# unasked: notes for coding agents

Shows the choices Claude made without asking, in one clickable line. Read docs/PRODUCT.md for why, docs/HOW_IT_WORKS.md for how.

## Confirm work
- `claude plugin validate .` and `claude plugin test .` must both pass.
- After changing `hooks/instructions.ts` or how messages are matched, also do a real `claude -p` run (docs/HOW_IT_WORKS.md). The tests imitate the engine and have missed a real bug before.

## Rules
- Never interrupt: no dialogs, no toasts, no blocking. Nothing is sent on the person's behalf.
- Text on screen is plain language, for someone who does not read code.
- Orange means one thing: a choice nobody has checked.
- No network, no files read, no dependencies, no build step.
- Logic goes in `hooks/choices.ts` and stays free of the engine; drawing stays in `hooks/register.tsx`.
- When behaviour a person can see changes, including its limits, update the guides in `docs/`. Keep the README short.
