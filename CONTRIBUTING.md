# Contributing

New here? Start with a [good first issue](https://github.com/mrinalchaturvedi27/unasked/labels/good%20first%20issue). Comment on it so nobody does the same work twice. For anything larger, open an issue before writing code.

## Set up

```sh
git clone https://github.com/mrinalchaturvedi27/unasked.git
cd unasked
claude --plugin-dir .
```

That opens Claude Code with your copy loaded. If you also installed unasked, turn that copy off first with `claude plugin disable unasked@unasked`. Working on the Codex side needs Node.js 24 and tmux too.

## Where things are

| Path | Holds |
| --- | --- |
| `hooks/instructions.ts` | What Claude and Codex are told, and the tool they call |
| `hooks/choices.ts` | The list itself, as plain functions |
| `hooks/register.tsx` | What Claude Code draws, and when |
| `codex/` | The Codex plugin and its panel |
| `foldpane/` | The panel package, kept in [its own repository](https://github.com/mrinalchaturvedi27/foldpane). Send panel changes there |
| `demo/` | The browser demo, a hand-made imitation |

[docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md) explains how the parts fit together and what is easy to get wrong.

## Before you open a pull request

None of these need a login:

```sh
claude plugin validate .
claude plugin test .
node --test codex/*.test.mjs foldpane/test/*.test.mjs
npx oxlint hooks codex types demo
npx -p typescript tsc -p .
```

The last one needs type files that Claude Code writes the first time you run `claude --plugin-dir .`.

If you changed `hooks/instructions.ts` or how messages are matched, also try it in a real chat. The tests imitate Claude Code and have missed a real bug before.

- Never interrupt the person or send anything for them. Drafts wait for Enter.
- Write what people see in plain language, for someone who does not read code.
- Orange means one thing: a choice nobody has checked.
- Keep it free of dependencies, network requests and a build step.
- When something people can see changes, update the guides in `docs/`. Keep the README short.
- Keep each pull request to one change, and say what you tested by hand.
