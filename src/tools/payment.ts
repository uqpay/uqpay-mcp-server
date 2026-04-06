import { z } from 'zod'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { UQPayClient } from '@uqpay/sdk'
import { toolOk, toolError, reqOpts } from './utils.js'

const onBehalfOf = z.string().optional().describe('Sub-account ID to act on behalf of. Pass the short account ID (e.g. "CB4488338944") to operate on a sub-account; omit to operate on the master account.')
const pageSize = z.number().int().min(1).max(100).default(20).describe('Results per page (default: 20)')
const pageNumber = z.number().int().min(1).default(1).describe('Page number, 1-based (default: 1)')

export function registerPaymentTools(server: McpServer, client: UQPayClient): void {

  // ─── Payment Intents ────────────────────────────────────────────────────────

  server.registerTool('payment_intent_create',
    {
      description: 'Create a payment intent.',
      inputSchema: {
        amount: z.string().describe('Payment amount as decimal string, e.g. "100.00". Must be a string, not a number.'),
        currency: z.string().describe('ISO 4217 currency code, e.g. "USD"'),
        merchant_order_id: z.string().describe('Your unique order ID for this payment'),
        return_url: z.string().describe('URL to redirect customer after payment'),
        description: z.string().describe('Description of the payment shown to the customer'),
        payment_method: z.record(z.unknown()).optional().describe('Payment method details (varies by method type)'),
        ip_address: z.string().optional().describe('Customer IP address for fraud detection'),
        payment_orders: z.record(z.unknown()).optional().describe('Split payment order details'),
        browser_info: z.record(z.unknown()).optional().describe('Customer browser info for 3DS authentication'),
        metadata: z.record(z.string()).optional().describe('Key-value metadata for your internal reference'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { on_behalf_of, ...rest } = p
        return toolOk(await client.payment.paymentIntents.create(rest as unknown as Parameters<typeof client.payment.paymentIntents.create>[0], reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('payment_intent_retrieve',
    { description: 'Retrieve a payment intent by ID.', inputSchema: { id: z.string().describe('Payment intent ID'), on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.payment.paymentIntents.retrieve(p.id, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('payment_intent_update',
    {
      description: 'Update a payment intent.',
      inputSchema: {
        id: z.string().describe('Payment intent ID'),
        amount: z.string().optional().describe('New payment amount as decimal string'),
        currency: z.string().optional().describe('ISO 4217 currency code'),
        merchant_order_id: z.string().optional().describe('Your unique order ID'),
        description: z.string().optional().describe('Payment description'),
        return_url: z.string().optional().describe('URL to redirect customer after payment'),
        customer_id: z.string().optional().describe('Customer ID to associate with this payment'),
        customer: z.record(z.unknown()).optional().describe('Customer details'),
        payment_orders: z.record(z.unknown()).optional().describe('Split payment order details'),
        metadata: z.record(z.string()).optional().describe('Key-value metadata'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { id, on_behalf_of, ...rest } = p
        return toolOk(await client.payment.paymentIntents.update(id, rest as unknown as Parameters<typeof client.payment.paymentIntents.update>[1], reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('payment_intent_confirm',
    {
      description: 'Confirm a payment intent to initiate the payment. The payment_method structure varies by type. Card example: {"type":"card","card":{"number":"4111111111111111","exp_month":"12","exp_year":"2026","cvc":"123"}}. PayNow example: {"type":"paynow"}. Check available_payment_method_types on the payment intent to see what methods are supported.',
      inputSchema: {
        id: z.string().describe('Payment intent ID'),
        payment_method: z.record(z.unknown()).optional().describe('Payment method details. Card: {"type":"card","card":{"number":"...","exp_month":"12","exp_year":"2026","cvc":"123"}}. PayNow: {"type":"paynow"}.'),
        ip_address: z.string().optional().describe('Customer IP address (recommended for fraud detection)'),
        browser_info: z.record(z.unknown()).optional().describe('Customer browser info for 3DS authentication (accept_header, user_agent, java_enabled, language, color_depth, screen_height, screen_width, time_zone_offset)'),
        return_url: z.string().optional().describe('Override return URL for this confirmation'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { id, on_behalf_of, ...rest } = p
        return toolOk(await client.payment.paymentIntents.confirm(id, rest as unknown as Parameters<typeof client.payment.paymentIntents.confirm>[1], reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('payment_intent_capture',
    {
      description: 'Capture an authorized payment intent.',
      inputSchema: {
        id: z.string().describe('Payment intent ID'),
        amount_to_capture: z.string().optional().describe('Amount to capture. Defaults to the full authorized amount if omitted.'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { id, on_behalf_of, ...rest } = p
        return toolOk(await client.payment.paymentIntents.capture(id, rest as unknown as Parameters<typeof client.payment.paymentIntents.capture>[1], reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('payment_intent_cancel',
    {
      description: 'Cancel a payment intent.',
      inputSchema: {
        id: z.string().describe('Payment intent ID'),
        cancellation_reason: z.enum(['duplicate', 'fraudulent', 'requested_by_customer', 'abandoned']).optional().describe('Reason for cancellation'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { id, on_behalf_of, ...rest } = p
        return toolOk(await client.payment.paymentIntents.cancel(id, rest as unknown as Parameters<typeof client.payment.paymentIntents.cancel>[1], reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('payment_intent_list',
    {
      description: 'List payment intents.',
      inputSchema: {
        page_size: pageSize,
        page_number: pageNumber,
        intent_status: z.enum(['REQUIRES_PAYMENT_METHOD', 'REQUIRES_CUSTOMER_ACTION', 'REQUIRES_CAPTURE', 'PENDING', 'SUCCEEDED', 'CANCELLED', 'FAILED']).optional().describe('Filter by intent status'),
        create_start_time: z.string().optional().describe('Filter by create start time (ISO 8601)'),
        create_end_time: z.string().optional().describe('Filter by create end time (ISO 8601)'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try { return toolOk(await client.payment.paymentIntents.list({ page_size: p.page_size, page_number: p.page_number, intent_status: p.intent_status, create_start_time: p.create_start_time, create_end_time: p.create_end_time }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  // ─── Payment Attempts ───────────────────────────────────────────────────────

  server.registerTool('payment_attempt_retrieve',
    { description: 'Retrieve a payment attempt by ID.', inputSchema: { id: z.string().describe('Payment attempt ID'), on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.payment.paymentAttempts.retrieve(p.id, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('payment_attempt_list',
    {
      description: 'List payment attempts.',
      inputSchema: {
        page_size: pageSize,
        page_number: pageNumber,
        payment_intent_id: z.string().optional().describe('Filter by payment intent ID'),
        attempt_status: z.enum(['INITIATED', 'AUTHENTICATION_REDIRECTED', 'PENDING_AUTHORIZATION', 'AUTHORIZED', 'CAPTURE_REQUESTED', 'SETTLED', 'SUCCEEDED', 'CANCELLED', 'EXPIRED', 'FAILED']).optional().describe('Filter by attempt status'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try { return toolOk(await client.payment.paymentAttempts.list({ page_size: p.page_size, page_number: p.page_number, payment_intent_id: p.payment_intent_id, attempt_status: p.attempt_status }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  // ─── Refunds ────────────────────────────────────────────────────────────────

  server.registerTool('payment_refund_create',
    {
      description: 'Create a refund for a payment.',
      inputSchema: {
        payment_intent_id: z.string().describe('Payment intent ID to refund'),
        amount: z.string().describe('Refund amount as decimal string, e.g. "50.00". Must be a string, not a number.'),
        reason: z.string().describe('Reason for the refund'),
        payment_attempt_id: z.string().optional().describe('Specific payment attempt ID to refund. Defaults to the latest successful attempt.'),
        metadata: z.record(z.string()).optional().describe('Key-value metadata'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { on_behalf_of, ...rest } = p
        return toolOk(await client.payment.refunds.create(rest as unknown as Parameters<typeof client.payment.refunds.create>[0], reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('payment_refund_list',
    {
      description: 'List refunds.',
      inputSchema: {
        page_size: pageSize,
        page_number: pageNumber,
        payment_intent_id: z.string().optional().describe('Filter by payment intent ID'),
        merchant_order_id: z.string().optional().describe('Filter by merchant order ID'),
        start_time: z.string().optional().describe('Filter by start time (ISO 8601)'),
        end_time: z.string().optional().describe('Filter by end time (ISO 8601)'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try { return toolOk(await client.payment.refunds.list({ page_size: p.page_size, page_number: p.page_number, payment_intent_id: p.payment_intent_id, merchant_order_id: p.merchant_order_id, start_time: p.start_time, end_time: p.end_time }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('payment_refund_retrieve',
    { description: 'Retrieve a refund by ID.', inputSchema: { id: z.string().describe('Refund ID'), on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.payment.refunds.retrieve(p.id, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  // ─── Settlements ────────────────────────────────────────────────────────────

  server.registerTool('payment_settlement_list',
    {
      description: 'List payment settlements.',
      inputSchema: {
        page_size: pageSize,
        page_number: pageNumber,
        payment_intent_id: z.string().optional().describe('Filter by payment intent ID'),
        settlement_batch_id: z.string().optional().describe('Filter by settlement batch ID'),
        settled_start_time: z.string().optional().describe('Filter by settled start time (ISO 8601)'),
        settled_end_time: z.string().optional().describe('Filter by settled end time (ISO 8601)'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try { return toolOk(await client.payment.settlements.list({ page_size: p.page_size, page_number: p.page_number, payment_intent_id: p.payment_intent_id, settlement_batch_id: p.settlement_batch_id, settled_start_time: p.settled_start_time, settled_end_time: p.settled_end_time }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  // ─── Balances ───────────────────────────────────────────────────────────────

  server.registerTool('payment_balance_retrieve',
    { description: 'Retrieve payment balance for a specific currency.', inputSchema: { currency: z.string().describe('ISO 4217 currency code, e.g. "USD"'), on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.payment.balances.retrieve(p.currency, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('payment_balance_list',
    { description: 'List all payment balances.', inputSchema: { page_size: pageSize, page_number: pageNumber, on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.payment.balances.list({ page_size: p.page_size, page_number: p.page_number }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  // ─── Payouts ────────────────────────────────────────────────────────────────

  server.registerTool('payment_payout_create',
    {
      description: 'Create a payout of collected payment funds to your bank account.',
      inputSchema: {
        payout_currency: z.string().describe('ISO 4217 currency code for the payout'),
        payout_amount: z.string().describe('Payout amount as decimal string, e.g. "1000.00". Must be a string, not a number.'),
        statement_descriptor: z.string().describe('Text that appears on your bank statement for this payout'),
        internal_note: z.string().optional().describe('Internal note for your records'),
        payout_account_id: z.string().optional().describe('Route funds to a UQPAY internal account instead of the configured external bank account'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { on_behalf_of, ...rest } = p
        return toolOk(await client.payment.payouts.create(rest as unknown as Parameters<typeof client.payment.payouts.create>[0], reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('payment_payout_retrieve',
    { description: 'Retrieve a payment payout by ID.', inputSchema: { id: z.string().describe('Payout ID'), on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.payment.payouts.retrieve(p.id, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('payment_payout_list',
    {
      description: 'List payment payouts.',
      inputSchema: {
        page_size: pageSize,
        page_number: pageNumber,
        payout_status: z.enum(['INITIATED', 'PROCESSING', 'SUCCEEDED', 'FAILED']).optional().describe('Filter by payout status'),
        start_time: z.string().optional().describe('Filter by start time (ISO 8601)'),
        end_time: z.string().optional().describe('Filter by end time (ISO 8601)'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try { return toolOk(await client.payment.payouts.list({ page_size: p.page_size, page_number: p.page_number, payout_status: p.payout_status, start_time: p.start_time, end_time: p.end_time }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  // ─── Bank Accounts ──────────────────────────────────────────────────────────

  server.registerTool('payment_bank_account_create',
    {
      description: 'Create a bank account to receive payment payouts.',
      inputSchema: {
        currency: z.string().describe('ISO 4217 currency code for this bank account'),
        account_number: z.string().describe('Bank account number or IBAN'),
        bank_name: z.string().describe('Name of the bank'),
        swift_code: z.string().describe('SWIFT/BIC code of the bank'),
        bank_country_code: z.string().describe('ISO 3166-1 alpha-2 country code of the bank'),
        bank_address: z.string().describe('Physical address of the bank'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { on_behalf_of, ...rest } = p
        return toolOk(await client.payment.bankAccounts.create(rest as unknown as Parameters<typeof client.payment.bankAccounts.create>[0], reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('payment_bank_account_retrieve',
    { description: 'Retrieve a payment bank account by ID.', inputSchema: { id: z.string().describe('Bank account ID'), on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.payment.bankAccounts.retrieve(p.id, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('payment_bank_account_update',
    {
      description: 'Update a payment bank account.',
      inputSchema: {
        id: z.string().describe('Bank account ID'),
        account_number: z.string().describe('Bank account number or IBAN'),
        bank_name: z.string().describe('Name of the bank'),
        swift_code: z.string().describe('SWIFT/BIC code of the bank'),
        bank_country_code: z.string().describe('ISO 3166-1 alpha-2 country code of the bank'),
        bank_address: z.string().describe('Physical address of the bank'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { id, on_behalf_of, ...rest } = p
        return toolOk(await client.payment.bankAccounts.update(id, rest as unknown as Parameters<typeof client.payment.bankAccounts.update>[1], reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('payment_bank_account_list',
    { description: 'List payment bank accounts.', inputSchema: { page_size: pageSize, page_number: pageNumber, on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.payment.bankAccounts.list({ page_size: p.page_size, page_number: p.page_number }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )
}
