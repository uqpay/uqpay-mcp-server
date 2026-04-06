import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { UQPayClient } from '@uqpay/sdk'
import { registerConnectTools } from './tools/connect.js'
import { registerSupportingTools } from './tools/supporting.js'
import { registerSimulatorTools } from './tools/simulator.js'
import { registerBankingTools } from './tools/banking.js'
import { registerIssuingTools } from './tools/issuing.js'
import { registerPaymentTools } from './tools/payment.js'

export function createMcpServer(client: UQPayClient, env: 'sandbox' | 'production' = 'sandbox'): McpServer {
  const server = new McpServer({ name: 'uqpay', version: '0.1.0' })
  registerConnectTools(server, client)
  registerSupportingTools(server, client)
  registerBankingTools(server, client)
  registerIssuingTools(server, client)
  registerPaymentTools(server, client)
  if (env === 'sandbox') registerSimulatorTools(server, client)
  return server
}
