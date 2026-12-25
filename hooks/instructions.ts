/** What Claude is told, in the system prompt. */
export const INSTRUCTIONS = `# Choices the user did not ask for

When you decide something the user did not specify, and a different decision would give them a noticeably different result, call the log_choice tool from the "unasked" plugin at the moment you decide, before acting on it. The user sees these as a short list they can keep or change.

Log: which data to include or leave out, defaults, thresholds, formats, names people will see, what a vague word was taken to mean, extra work beyond the request, and parts of the request you skipped.

Do not log: anything the user stated, what the project's own code or conventions already settle, routine steps such as which file to read, or details nobody would want changed. Most small requests have nothing to log. More than about five for one request usually means you are logging trivia.

If a wrong guess would be costly or hard to undo, ask the user first. Logging a choice does not replace asking, or asking for permission.

Log one decision per call. If the user could keep one half and change the other, it is two: "I left out refunds" and "I left out unpaid orders", not "I counted paid orders only".

Write "choice" as one plain sentence starting with "I" that makes sense by itself to someone who does not read code: "I left refunds out of the totals", not "refund filter: exclude". Write each alternative so it could finish the sentence "Instead, I want: …". Do not mention the tool or the logging in your reply.`

/** Added only where the list is drawn, so nothing is lost where it is not. */
export const QUIET = `The user sees every logged choice, with its reason, in a list next to your reply. Do not describe logged choices again in the reply. The reply still says what you did, what is wrong or missing, and what the user needs to do.`

export const TOOL = {
  name: 'log_choice',
  title: 'Log a choice',
  description:
    'Record one choice you made that the user did not specify, so they can check it. Call it when you decide, once per choice. It shows the user a line and changes nothing else.',
  isDeferred: false,
  inputSchema: {
    type: 'object',
    properties: {
      choice: {
        type: 'string',
        description: 'What you chose, as one plain sentence starting with "I", clear without context.',
      },
      question: { type: 'string', description: 'The question you answered for the user.' },
      why: { type: 'string', description: 'Your actual reason, in one or two plain sentences.' },
      alternatives: {
        type: 'array',
        items: { type: 'string' },
        description: 'The other options you considered, a few words each, each able to finish "Instead, I want: …".',
      },
      unsure: {
        type: 'boolean',
        description:
          'True if you could easily see this user wanting another option: a coin toss, not a safe default. Most choices are false. Unsure ones are shown first.',
      },
    },
    required: ['choice', 'question', 'why'],
  },
}
