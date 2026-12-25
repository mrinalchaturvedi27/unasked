# How it works

```
you send a message ──> its id is remembered            (session.append)
Claude decides something ──> calls log_choice           (tool.call)
                               └─> saved with the chat   ($.state, lasts: transcript)
                                     ├─> line above the input box  (AbovePrompt)
                                     └─> line under the message    (UserMessage)
OK, keep it ──> kept
Change it ──> draft in the input box ──> you send it ──> changed   (prompt.submit)
```

| File | Holds |
|---|---|
| `hooks/instructions.ts` | What Claude is told, and the tool's definition. Most tuning happens here. |
| `hooks/choices.ts` | Plain functions on the list: read input, add, settle, draft. No engine. |
| `hooks/register.tsx` | The hooks and the drawing. |
| `types/index.d.ts` | The saved values and their types. |
| `hooks/*.test.*` | Tests. |

## Things that are easy to get wrong

- **Who sent a message.** `claude -p` prompts arrive with the origin `unclassified`, not `sdk`. Leaving that out saved choices with no message, and no test noticed until a real run.
- **Message ids.** One message can be drawn as several rows whose ids share the first 24 characters, so that part is the key.
- **Matching a correction.** A choice counts as changed only if the sent message still contains the drafted words. If you rewrite them, it stays unchecked.
- **Counts across chats** are written with a version check, since several chats can write at once.
- **Installed and `--plugin-dir` copies keep separate counts.**

## Develop

```bash
claude plugin validate .
claude plugin test .
claude --plugin-dir .      # try it for real
```

A real check from the command line, in a scratch folder (this uses tokens):

```bash
claude -p "Read sales.csv and write report.md with total sales" \
  --plugin-dir ~/Developer/unasked --permission-mode acceptEdits \
  --output-format stream-json --verbose | grep log_choice
```
