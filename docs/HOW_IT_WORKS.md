# How it works

```
you send a message ──> its id is remembered            (session.append)
Claude decides something ──> calls log_choice           (tool.call)
                               └─> saved with the chat   ($.state, lasts: transcript)
                                     ├─> line above the input box  (AbovePrompt)
                                     └─> line under the message    (UserMessage)
                                     └─> one quiet line in the chat (ToolUse, ToolResult)
you open a list ──> its choices are looked at
OK, keep it ──> kept
Instead: … ──> draft in the input box ──> you send it ──> changed   (prompt.submit)
                                            └─> the request's other choices stay above the box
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
- **Rows above the input box are few.** The engine gives `maxRows`; in an 80×24 terminal the line gets about 8. Check any change to the opened choice at that size in a real terminal, since the tests do not lay anything out.
- **Matching a correction.** A choice counts as changed only if the sent message still quotes it, in double quotes. The words around the quote can be edited.
- **Order inside `prompt.submit`.** The engine adds the message to the chat inside `next()`, so `session.append` runs before `next()` returns. Whether a message is a correction has to be worked out before calling `next()`. The tests did not catch this; a real resumed run did.
- **Telling Claude not to repeat itself** happens only where `prompt.compose` reports a surface, so a `claude -p` run does not show it. Check it in a real interactive chat.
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
