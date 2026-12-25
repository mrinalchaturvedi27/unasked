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
  empty?: string
  dismissAll?: string
  items?: () => PanelItem[]
  server?: { name: string, entry: URL }
  afterPaste?: (item: PanelItem) => PanelItem
  onEvent?: (value: unknown) => PanelItem | undefined
}
export function launch(options: PanelOptions, codexArgs?: string[]): void
export function sendEvent(socket: string | undefined, value: unknown): void
