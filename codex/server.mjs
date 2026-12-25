import { randomUUID } from 'node:crypto'
import { sendEvent } from '../foldpane/index.mjs'
import { createInterface } from 'node:readline'
import manifest from '../.codex-plugin/plugin.json' with { type: 'json' }
import { TOOL } from '../hooks/instructions.ts'
import { fromInput } from '../hooks/choices.ts'

// Codex may share one MCP process across threads. Keep records in the
// conversation's tool calls, never in a process-wide list.
const tool = {
  name: TOOL.name,
  description: TOOL.description,
  inputSchema: {
    ...TOOL.inputSchema,
    properties: {
      ...TOOL.inputSchema.properties,
      choice: { ...TOOL.inputSchema.properties.choice, maxLength: 200 },
      reviewId: { type: 'string', description: 'The review ID supplied for this prompt.' },
    },
  },
  annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
}

const versions = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05']

const connectionId = randomUUID()

function handle({ method, params, id }) {
  switch (method) {
    case 'initialize':
      if (typeof params?.protocolVersion !== 'string')
        return { error: { code: -32602, message: 'Missing protocol version' } }
      return { result: {
        protocolVersion: versions.includes(params.protocolVersion) ? params.protocolVersion : versions[0],
        capabilities: { tools: {} },
        serverInfo: { name: manifest.name, version: manifest.version },
      } }
    case 'ping':
      return { result: {} }
    case 'tools/list':
      return { result: { tools: [tool] } }
    case 'tools/call': {
      if (params?.name !== tool.name)
        return { error: { code: -32602, message: 'Unknown tool' } }
      const args = params.arguments ?? {}
      if (typeof args.choice === 'string' && args.choice.replace(/\s+/g, ' ').trim().length > 200)
        return { result: { isError: true, content: [{ type: 'text', text: 'Shorten the choice to 200 characters while preserving its distinguishing details, then retry.' }] } }
      const choice = fromInput(args, '', '')
      if (!choice?.question || !choice.why)
        return { result: { isError: true, content: [{ type: 'text', text: 'Provide choice, question and why.' }] } }
      // Optional local panel. A missing panel never blocks the normal reply.
      const scope = typeof args.reviewId === 'string' && /^[a-f0-9-]{36}$/i.test(args.reviewId)
        ? args.reviewId : JSON.stringify([connectionId, id])
      sendEvent(process.argv[2], { ...choice, scope })
      return { result: { content: [{ type: 'text', text: 'Noted: ' + choice.choice }] } }
    }
    default:
      return { error: { code: -32601, message: 'Method not found' } }
  }
}

for await (const line of createInterface({ input: process.stdin })) {
  let request
  try {
    request = JSON.parse(line)
  } catch {
    console.log(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }))
    continue
  }
  if (request?.id == null) continue
  console.log(JSON.stringify({ jsonrpc: '2.0', id: request.id, ...handle(request) }))
}
