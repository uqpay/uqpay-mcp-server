import { z } from 'zod'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { UQPayClient } from '@uqpay/sdk'
import { toolOk, toolError, reqOpts } from './utils.js'

const onBehalfOf = z.string().optional().describe(
  'Sub-account ID to act on behalf of. Pass the short account ID (e.g. "CB4488338944") to operate on a sub-account; omit to operate on the master account.'
)

export function registerSimulatorTools(server: McpServer, client: UQPayClient): void {
  server.registerTool(
    'simulator_issuing_authorize',
    {
      description: 'SANDBOX ONLY. Simulate an issuing card authorization.',
      inputSchema: {
        card_id: z.string().describe('Card ID to simulate authorization for'),
        transaction_amount: z.number().describe('Authorization amount as a number, e.g. 50.00'),
        transaction_currency: z.string().describe('ISO 4217 currency code, e.g. "USD"'),
        merchant_name: z.string().describe('Merchant name'),
        merchant_category_code: z.string().describe('Merchant Category Code, e.g. "5411"'),
        transaction_status: z.string().default('APPROVED').describe('Transaction status for the authorization (default: "APPROVED")'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (params) => {
      try {
        const result = await client.simulator.issuing.authorize(
          {
            card_id: params.card_id,
            transaction_amount: params.transaction_amount,
            transaction_currency: params.transaction_currency,
            merchant_name: params.merchant_name,
            merchant_category_code: params.merchant_category_code,
            transaction_status: params.transaction_status,
          },
          reqOpts(params.on_behalf_of)
        )
        return toolOk(result)
      } catch (err) {
        return toolError(err)
      }
    }
  )

  server.registerTool(
    'simulator_issuing_reverse',
    {
      description: 'SANDBOX ONLY. Simulate a reversal on a previously authorized transaction.',
      inputSchema: {
        transaction_id: z.string().describe('Transaction ID to reverse'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (params) => {
      try {
        const result = await client.simulator.issuing.reverse(
          { transaction_id: params.transaction_id },
          reqOpts(params.on_behalf_of)
        )
        return toolOk(result)
      } catch (err) {
        return toolError(err)
      }
    }
  )

  server.registerTool(
    'simulator_deposit_create',
    {
      description: 'SANDBOX ONLY. Simulate a deposit into a banking account.',
      inputSchema: {
        amount: z.number().describe('Deposit amount as a number, e.g. 1000.00'),
        currency: z.string().describe('ISO 4217 currency code, e.g. "USD"'),
        sender_swift_code: z.string().describe('Sender SWIFT/BIC code'),
        receiver_account_number: z.string().optional().describe('Receiver account number. If omitted, the deposit goes to your default account.'),
        sender_account_number: z.string().optional().describe('Sender account number'),
        sender_country: z.string().optional().describe('Sender country code'),
        sender_name: z.string().optional().describe('Sender name'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (params) => {
      try {
        const result = await client.simulator.deposits.simulate(
          {
            amount: params.amount,
            currency: params.currency,
            sender_swift_code: params.sender_swift_code,
            receiver_account_number: params.receiver_account_number,
            sender_account_number: params.sender_account_number,
            sender_country: params.sender_country,
            sender_name: params.sender_name,
          },
          reqOpts(params.on_behalf_of)
        )
        return toolOk(result)
      } catch (err) {
        return toolError(err)
      }
    }
  )
}
