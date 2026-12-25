/** One choice Claude made without asking. */
export type Choice = {
  id: string
  /** The message it was made for (see `messageKey`). */
  message: string
  /** What Claude chose, as a sentence. The title a person sees. */
  choice: string
  question: string
  why: string
  alternatives: string[]
  affectsResults: boolean
  /** `open` until the person keeps it or asks for something else. */
  status: 'open' | 'kept' | 'changed'
}

/** Counts across all chats, for judging whether the tool earns its place. */
export type Totals = { logged: number; kept: number; changed: number }

declare module 'claude-code' {
  interface PluginState {
    unasked: {
      /** Every choice in this chat, oldest first. Kept with the conversation. */
      choices: Choice[]
      /** The newest message a person sent. Kept with the conversation. */
      message: string
      /** By line, or line and choice: whether the person has it open. */
      open: StateFamily<boolean>
    }
  }
}
