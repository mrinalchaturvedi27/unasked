export type Action = { label: string } & (
  { draft: string, dismiss?: never } | { dismiss: true, draft?: never }
)
export interface PanelItem {
  id: string
  title: string
  priority?: boolean
  details?: string[]
  actions: Action[]
}
export interface PanelOptions {
  title: string
  /** The tool to open above the panel. Default: codex. */
  command?: string
  empty?: string
  dismissAll?: string
  items?: () => PanelItem[]
  /** Codex only. */
  server?: { name: string, entry: URL }
  afterPaste?: (item: PanelItem) => PanelItem
  onEvent?: (value: unknown) => PanelItem | undefined
}
export function launch(options: PanelOptions, args?: string[]): void
export function sendEvent(socket: string | undefined, value: unknown): void
