#!/usr/bin/env node
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { parseArgs } from 'node:util'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { createClient } from './client.js'
import { createMcpServer } from './server.js'

function parseCliArgs(): {
  apiKey: string
  clientId: string
  env: 'sandbox' | 'production'
  transport: 'stdio' | 'sse' | 'http'
  port: number
} {
  const { values } = parseArgs({
    options: {
      'api-key': { type: 'string' },
      'client-id': { type: 'string' },
      'env': { type: 'string' },
      'transport': { type: 'string' },
      'port': { type: 'string' },
    },
    strict: false,
  })

  const apiKey = (values['api-key'] as string | undefined) ?? process.env['UQPAY_API_KEY']
  const clientId = (values['client-id'] as string | undefined) ?? process.env['UQPAY_CLIENT_ID']
  const envVal = (values['env'] as string | undefined) ?? process.env['UQPAY_ENV'] ?? 'sandbox'

  const missing: string[] = []
  if (!apiKey) missing.push('--api-key or UQPAY_API_KEY')
  if (!clientId) missing.push('--client-id or UQPAY_CLIENT_ID')
  if (missing.length > 0) {
    console.error(`Error: missing required arguments: ${missing.join(', ')}`)
    console.error(
      'Usage: uqpay-mcp --api-key <key> --client-id <id> [--env sandbox|production] [--transport stdio|sse|http] [--port 18080]'
    )
    process.exit(1)
  }

  if (envVal !== 'sandbox' && envVal !== 'production') {
    console.error('Error: --env must be "sandbox" or "production"')
    process.exit(1)
  }

  const transportVal = (values['transport'] as string | undefined) ?? 'stdio'
  if (transportVal !== 'stdio' && transportVal !== 'sse' && transportVal !== 'http') {
    console.error('Error: --transport must be "stdio", "sse", or "http"')
    process.exit(1)
  }

  const portVal = parseInt((values['port'] as string | undefined) ?? '18080', 10)
  if (isNaN(portVal) || portVal <= 0) {
    console.error('Error: --port must be a positive integer')
    process.exit(1)
  }

  return {
    apiKey: apiKey as string,
    clientId: clientId as string,
    env: envVal as 'sandbox' | 'production',
    transport: transportVal as 'stdio' | 'sse' | 'http',
    port: portVal,
  }
}

async function main(): Promise<void> {
  const { apiKey, clientId, env, transport, port } = parseCliArgs()
  const uqpayClient = createClient({ apiKey, clientId, env })

  if (transport === 'sse') {
    const sessions = new Map<string, SSEServerTransport>()

    const httpServer = createServer(async (req: IncomingMessage, res: ServerResponse) => {
      try {
        if (req.method === 'GET' && req.url === '/sse') {
          const sseTransport = new SSEServerTransport('/messages', res)
          sessions.set(sseTransport.sessionId, sseTransport)
          sseTransport.onclose = () => sessions.delete(sseTransport.sessionId)
          const mcpServer = createMcpServer(uqpayClient, env)
          await mcpServer.connect(sseTransport)
        } else if (req.method === 'POST' && req.url?.startsWith('/messages')) {
          const sessionId =
            new URL(req.url, 'http://localhost').searchParams.get('sessionId') ?? ''
          const sseTransport = sessions.get(sessionId)
          if (!sseTransport) {
            res.writeHead(404).end('Session not found')
            return
          }
          await sseTransport.handlePostMessage(req, res)
        } else {
          res.writeHead(404).end('Not found')
        }
      } catch (err) {
        console.error('SSE request error:', err)
        if (!res.headersSent) res.writeHead(500).end('Internal server error')
      }
    })

    httpServer.listen(port, () => {
      console.error(`UQPAY MCP server (SSE) listening on http://localhost:${port}/sse`)
    })
  } else if (transport === 'http') {
    const httpServer = createServer(async (req: IncomingMessage, res: ServerResponse) => {
      try {
        if (req.url === '/mcp') {
          // Stateless mode (sessionIdGenerator: undefined) means no session is maintained between
          // requests. Each HTTP call is a self-contained MCP interaction, so a fresh McpServer and
          // transport are created per request. This is heavier than SSE but requires no server-side
          // session state, making it suitable for serverless or load-balanced deployments.
          const httpTransport = new StreamableHTTPServerTransport({
            sessionIdGenerator: undefined,
          })
          const mcpServer = createMcpServer(uqpayClient, env)
          await mcpServer.connect(httpTransport)
          await httpTransport.handleRequest(req, res)
        } else {
          res.writeHead(404).end('Not found')
        }
      } catch (err) {
        console.error('HTTP request error:', err)
        if (!res.headersSent) res.writeHead(500).end('Internal server error')
      }
    })

    httpServer.listen(port, () => {
      console.error(
        `UQPAY MCP server (Streamable HTTP) listening on http://localhost:${port}/mcp`
      )
    })
  } else {
    const mcpServer = createMcpServer(uqpayClient, env)
    const stdioTransport = new StdioServerTransport()
    await mcpServer.connect(stdioTransport)
  }
}

main().catch((err) => {
  console.error('Fatal:', err)
  process.exit(1)
})
