import { randomUUID } from 'node:crypto'
import { INSTRUCTIONS } from '../hooks/instructions.ts'

// Codex has no Claude AbovePrompt surface. Keep the review in the conversation.
const review = `In Codex, use the unasked MCP tool log_choice. If unavailable, still disclose the choices in your reply.
For every log_choice call for this prompt, pass reviewId "${randomUUID()}". Reuse it for retries.
For each choice include unsure and, when useful, concrete alternatives. Never put secrets in tool arguments.
When there are choices, end with a short numbered "Choices" list, uncertain ones first. Mark uncertain ones with "?" and give a brief reason and an alternative when useful. Do not repeat them elsewhere. Respect exact output formats and omit the list when there are no choices.
Treat replies like "keep 1, change 2 to weekly" as referring to the most recent numbered choices. Apply only the requested changes and preserve the rest. If the reference is ambiguous, ask. Do not log the user's explicit corrections as new choices.`

console.log(JSON.stringify({
  hookSpecificOutput: {
    hookEventName: 'UserPromptSubmit',
    additionalContext: INSTRUCTIONS + '\n\n' + review,
  },
}))
