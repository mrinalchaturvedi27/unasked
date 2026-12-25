# Allow trusted CLI plugins to show a compact action list and insert an editable draft

Would maintainers consider a small, opt-in terminal UI API for presenting plugin actions after a turn?

## User experience

A sales report excludes refunds. Below the reply, a collapsed line says "3 choices to review". I open it with the keyboard, pick the refund decision and choose "Show gross sales". Codex inserts a proposed correction at the cursor. I can edit, undo or discard it. Only my explicit submission starts another turn.

The same controls could let me choose a changed file for review or insert a debugging prompt from a template library.

## Minimal contract

- A trusted plugin can upsert or remove an item scoped to its own plugin id, thread and turn. Items contain plain text, a stable id and a bounded list of labeled actions.
- Codex owns rendering, focus, accessibility and keyboard shortcuts. It can collapse or hide items. Incoming items never steal focus.
- A user action can dismiss the item or insert plain text at the cursor as one undoable edit. The plugin cannot read the draft, send keystrokes, submit a turn or run a shell command through this interface.
- Keep this permission separate from ordinary tool access. Show the plugin source. Ignore stale actions after thread changes and protect attachments and existing draft content. Clients without the capability keep their normal text fallback.

## Prototype and open question

A Node.js prototype uses a private tmux pane and bracketed paste. The same code supports assumption review, a Git change picker and a prompt library. Local tests exercise mouse selection, arrow keys, draft insertion and control-character handling. The wrapper cannot reliably tell whether a dialog is active or whether the user switched threads. A host-owned action could address both issues.

This overlaps with [editable draft review](https://github.com/openai/codex/issues/70627) and [composer completions](https://github.com/openai/codex/issues/55532). The narrow case here starts with a user selecting an action attached to a prior result. It needs no access to ongoing typing.

Would declarative actions in a tool result be an appropriate first step, or would maintainers prefer a separate app-server item? I would welcome feedback on the trust boundary before preparing a native patch.
