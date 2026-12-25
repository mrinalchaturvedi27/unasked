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
  /** Claude's own doubt: the person could easily want another option. Shown first. */
  unsure: boolean
  /** The person has had its list open. */
  seen?: boolean
  /** `open` until the person keeps it or asks for something else. */
  status: 'open' | 'kept' | 'changed'
}

/** Counts across all chats, for judging whether the tool earns its place. */
export type Totals = { logged: number; seen: number; kept: number; changed: number }

declare module 'claude-code' {
  interface PluginState {
    unasked: {
      /** Every choice in this chat, oldest first. Kept with the conversation. */
      choices: Choice[]
      /** The newest message a person sent. Kept with the conversation. */
      message: string
      /** Earlier messages whose unchecked choices stay above the box: those being corrected. */
      carried: string[]
      /** The message being sent corrects a choice. */
      correcting: boolean
      /** By line: whether the person has its list open. */
      open: StateFamily<boolean>
      /** By line: the id of the choice opened in it, shown alone; empty for the list. */
      openRow: StateFamily<string>
    }
  }
}
