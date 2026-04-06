import { z } from 'zod'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { UQPayClient } from '@uqpay/sdk'
import { toolOk, toolError, reqOpts } from './utils.js'

const onBehalfOf = z.string().optional().describe(
  'Sub-account ID to act on behalf of. Pass the short account ID (e.g. "CB4488338944") to operate on a sub-account; omit to operate on the master account.'
)
const pageSize = z.number().int().min(1).max(100).default(20).describe('Results per page (default: 20)')
const pageNumber = z.number().int().min(1).default(1).describe('Page number, 1-based (default: 1)')

export function registerIssuingTools(server: McpServer, client: UQPayClient): void {

  // ─── Balances ───────────────────────────────────────────────────────────────

  server.registerTool('issuing_balance_retrieve',
    { description: 'Retrieve issuing balance for a specific currency.', inputSchema: { currency: z.string().describe('ISO 4217 currency code, e.g. "USD"'), on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.issuing.balances.retrieve(p.currency, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('issuing_balance_list',
    { description: 'List issuing balances.', inputSchema: { page_size: pageSize, page_number: pageNumber, on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.issuing.balances.list({ page_size: p.page_size, page_number: p.page_number }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('issuing_balance_transaction_list',
    {
      description: 'List issuing balance transactions.',
      inputSchema: {
        page_size: pageSize, page_number: pageNumber,
        start_time: z.string().optional().describe('Start time ISO 8601'),
        end_time: z.string().optional().describe('End time ISO 8601'),
        currency: z.string().optional().describe('Filter by currency'),
        transaction_type: z.string().optional().describe('Filter by transaction type'),
        transaction_status: z.string().optional().describe('Filter by transaction status'),
        transaction_id: z.string().optional().describe('Filter by transaction ID'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try { return toolOk(await client.issuing.balances.listTransactions({ page_size: p.page_size, page_number: p.page_number, start_time: p.start_time, end_time: p.end_time, currency: p.currency, transaction_type: p.transaction_type, transaction_status: p.transaction_status, transaction_id: p.transaction_id }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  // ─── Cardholders ────────────────────────────────────────────────────────────

  server.registerTool('issuing_cardholder_create',
    {
      description: 'Create a cardholder.',
      inputSchema: {
        email: z.string().describe('Cardholder email address'),
        first_name: z.string().describe('First name'),
        last_name: z.string().describe('Last name'),
        country_code: z.string().describe('ISO 3166-1 alpha-2 country code, e.g. "SG"'),
        phone_number: z.string().describe('Phone number including country code, e.g. "+6591234567"'),
        date_of_birth: z.string().optional().describe('Date of birth, format YYYY-MM-DD'),
        residential_address: z.object({
          country: z.string().describe('ISO 3166-1 alpha-2 country code'),
          city: z.string().describe('City'),
          line1: z.string().describe('Address line 1'),
          state: z.string().optional().describe('State or province'),
          line2: z.string().optional().describe('Address line 2'),
          district: z.string().optional(),
          line_en: z.string().optional().describe('Address in English (required by some BINs)'),
          postal_code: z.string().optional(),
        }).optional().describe('Residential address'),
        gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
        nationality: z.string().optional().describe('ISO 3166-1 alpha-2 nationality code'),
        identity: z.object({
          type: z.string().describe('Identity document type, e.g. "PASSPORT", "ID_CARD"'),
          number: z.string().describe('Document number'),
          front_file: z.string().optional().describe('Base64 encoded front side image'),
          back_file: z.string().optional().describe('Base64 encoded back side image (required for ID_CARD)'),
          hand_file: z.string().optional().describe('Base64 encoded hand-held photo (required for PASSPORT)'),
        }).optional().describe('Identity document'),
        document_type: z.enum(['pdf', 'png', 'jpg', 'jpeg']).optional().describe('File type for the document field'),
        document: z.string().optional().describe('Base64 encoded document (e.g. proof of address). Use with document_type.'),
        kyc_verification: z.object({
          method: z.enum(['THIRD_PARTY', 'SUMSUB_REDIRECT']).describe('THIRD_PARTY: provide identity data directly; SUMSUB_REDIRECT: redirect to external IDV provider'),
        }).optional().describe('KYC verification method'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { on_behalf_of, ...rest } = p
        return toolOk(await client.issuing.cardholders.create(rest as unknown as Parameters<typeof client.issuing.cardholders.create>[0], reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('issuing_cardholder_list',
    {
      description: 'List cardholders.',
      inputSchema: {
        page_size: pageSize, page_number: pageNumber,
        cardholder_status: z.enum(['FAILED', 'PENDING', 'SUCCESS', 'INCOMPLETE']).optional().describe('Filter by cardholder status'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try { return toolOk(await client.issuing.cardholders.list({ page_size: p.page_size, page_number: p.page_number, cardholder_status: p.cardholder_status }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('issuing_cardholder_retrieve',
    { description: 'Retrieve a cardholder by ID.', inputSchema: { id: z.string().describe('Cardholder ID'), on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.issuing.cardholders.retrieve(p.id, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('issuing_cardholder_update',
    {
      description: 'Update a cardholder.',
      inputSchema: {
        id: z.string().describe('Cardholder ID'),
        country_code: z.string().optional().describe('ISO 3166-1 alpha-2 country code'),
        email: z.string().optional().describe('Email address'),
        phone_number: z.string().optional().describe('Phone number including country code'),
        date_of_birth: z.string().optional().describe('Date of birth, format YYYY-MM-DD'),
        residential_address: z.object({
          country: z.string().describe('ISO 3166-1 alpha-2 country code'),
          city: z.string().describe('City'),
          line1: z.string().describe('Address line 1'),
          state: z.string().optional(),
          line2: z.string().optional(),
          district: z.string().optional(),
          line_en: z.string().optional().describe('Address in English'),
          postal_code: z.string().optional(),
        }).optional().describe('Residential address'),
        gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
        nationality: z.string().optional().describe('ISO 3166-1 alpha-2 nationality code'),
        identity: z.object({
          type: z.string().describe('Document type, e.g. "PASSPORT", "ID_CARD"'),
          number: z.string().describe('Document number'),
          front_file: z.string().optional().describe('Base64 encoded front side image'),
          back_file: z.string().optional().describe('Base64 encoded back side image'),
          hand_file: z.string().optional().describe('Base64 encoded hand-held photo'),
        }).optional().describe('Identity document'),
        document_type: z.enum(['pdf', 'png', 'jpg', 'jpeg']).optional().describe('File type for the document field'),
        document: z.string().optional().describe('Base64 encoded document. Use with document_type.'),
        kyc_verification: z.object({
          method: z.enum(['THIRD_PARTY', 'SUMSUB_REDIRECT']),
        }).optional(),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { id, on_behalf_of, ...rest } = p
        return toolOk(await client.issuing.cardholders.update(id, rest as unknown as Parameters<typeof client.issuing.cardholders.update>[1], reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  // ─── Cards ──────────────────────────────────────────────────────────────────

  server.registerTool('issuing_card_create',
    {
      description: 'Create an issuing card. Requires a cardholder_id and a card_product_id. Call issuing_product_list first — each product has a required_fields array that specifies which cardholder KYC fields must be provided via cardholder_required_fields (e.g. identity, residential_address, date_of_birth). If the cardholder already satisfies the product KYC requirements, cardholder_required_fields can be omitted.',
      inputSchema: {
        card_currency: z.enum(['SGD', 'USD']).describe('Card billing currency'),
        cardholder_id: z.string().describe('Cardholder ID to associate this card with'),
        card_product_id: z.string().describe('Card product ID defining the card programme'),
        card_limit: z.number().optional().describe('Spending limit for the card'),
        spending_controls: z.array(z.object({
          interval: z.string().describe('Time interval for the limit, e.g. "DAILY", "WEEKLY", "MONTHLY", "ALL_TIME"'),
          categories: z.array(z.string()).optional().describe('MCC categories to restrict. Omit to apply to all categories.'),
          amount: z.number().optional().describe('Maximum spend amount for this interval'),
        })).optional().describe('Spending controls per interval'),
        risk_controls: z.object({
          allow_contactless: z.boolean().optional().describe('Allow contactless (tap-to-pay) transactions'),
          allow_atm: z.boolean().optional().describe('Allow ATM withdrawals'),
          allow_online: z.boolean().optional().describe('Allow online transactions'),
        }).optional().describe('Risk controls for the card'),
        metadata: z.record(z.unknown()).optional().describe('Key-value metadata for your internal reference'),
        usage_type: z.enum(['NORMAL', 'ONE_TIME']).optional().describe('Card usage type. ONE_TIME cards are cancelled after first use.'),
        auto_cancel_trigger: z.enum(['ON_AUTH', 'ON_CAPTURE']).optional().describe('When to auto-cancel a ONE_TIME card'),
        expiry_at: z.string().optional().describe('Custom card expiry date, format YYYY-MM-DD'),
        cardholder_required_fields: z.object({
          gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
          nationality: z.string().optional().describe('ISO 3166-1 alpha-2 nationality'),
          phone_number: z.string().optional(),
          date_of_birth: z.string().optional().describe('YYYY-MM-DD'),
          residential_address: z.object({
            country: z.string(), city: z.string(), line1: z.string(),
            state: z.string().optional(), line2: z.string().optional(),
            district: z.string().optional(), line_en: z.string().optional(), postal_code: z.string().optional(),
          }).optional(),
          identity: z.object({
            type: z.string(), number: z.string(),
            front_file: z.string().optional(), back_file: z.string().optional(), hand_file: z.string().optional(),
          }).optional(),
          kyc_verification: z.object({
            method: z.enum(['THIRD_PARTY', 'SUMSUB_REDIRECT']),
          }).optional(),
        }).optional().describe('Supplement missing cardholder KYC fields required by this card product'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { on_behalf_of, ...rest } = p
        return toolOk(await client.issuing.cards.create(rest as unknown as Parameters<typeof client.issuing.cards.create>[0], reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('issuing_card_list',
    {
      description: 'List issuing cards.',
      inputSchema: {
        page_size: pageSize, page_number: pageNumber,
        card_number: z.string().optional().describe('Filter by card number'),
        card_status: z.enum(['PENDING', 'ACTIVE', 'FROZEN', 'BLOCKED', 'CANCELLED', 'LOST', 'STOLEN', 'FAILED']).optional().describe('Filter by card status'),
        cardholder_id: z.string().optional().describe('Filter by cardholder ID'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try { return toolOk(await client.issuing.cards.list({ page_size: p.page_size, page_number: p.page_number, card_number: p.card_number, card_status: p.card_status, cardholder_id: p.cardholder_id }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('issuing_card_retrieve',
    { description: 'Retrieve an issuing card by ID.', inputSchema: { id: z.string().describe('Card ID'), on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.issuing.cards.retrieve(p.id, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('issuing_card_update',
    {
      description: 'Update an issuing card.',
      inputSchema: {
        id: z.string().describe('Card ID'),
        card_limit: z.number().optional().describe('New spending limit for the card'),
        no_pin_payment_amount: z.number().optional().describe('Maximum amount allowed for no-PIN payments'),
        spending_controls: z.array(z.object({
          interval: z.string().describe('Time interval, e.g. "DAILY", "WEEKLY", "MONTHLY", "ALL_TIME"'),
          categories: z.array(z.string()).optional().describe('MCC categories to restrict'),
          amount: z.number().optional().describe('Maximum spend amount for this interval'),
        })).optional().describe('Spending controls per interval'),
        risk_controls: z.object({
          allow_contactless: z.boolean().optional(),
          allow_atm: z.boolean().optional(),
          allow_online: z.boolean().optional(),
        }).optional().describe('Risk controls for the card'),
        metadata: z.record(z.unknown()).optional().describe('Key-value metadata'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { id, on_behalf_of, ...rest } = p
        return toolOk(await client.issuing.cards.update(id, rest as unknown as Parameters<typeof client.issuing.cards.update>[1], reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('issuing_card_update_status',
    {
      description: 'Update an issuing card status.',
      inputSchema: {
        id: z.string().describe('Card ID'),
        card_status: z.enum(['ACTIVE', 'FROZEN', 'CANCELLED']).describe('New card status'),
        update_reason: z.string().optional().describe('Reason for status update'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try { return toolOk(await client.issuing.cards.updateStatus(p.id, { card_status: p.card_status, update_reason: p.update_reason }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('issuing_card_retrieve_sensitive',
    { description: 'Retrieve sensitive card details (CVV, expiry, full PAN). PCI DSS: handle the response in a secure context and do not log or persist the raw PAN/CVV.', inputSchema: { id: z.string().describe('Card ID'), on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.issuing.cards.retrieveSecure(p.id, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('issuing_card_recharge',
    {
      description: 'Recharge (top up) an issuing card.',
      inputSchema: {
        id: z.string().describe('Card ID'),
        amount: z.number().describe('Amount to recharge as a number, e.g. 10 (not a string).'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try { return toolOk(await client.issuing.cards.recharge(p.id, { amount: p.amount }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('issuing_card_withdraw',
    {
      description: 'Withdraw funds from an issuing card.',
      inputSchema: {
        id: z.string().describe('Card ID'),
        amount: z.number().describe('Amount to withdraw as a number, e.g. 5 (not a string).'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try { return toolOk(await client.issuing.cards.withdraw(p.id, { amount: p.amount }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('issuing_card_activate',
    {
      description: 'Activate a physical issuing card.',
      inputSchema: {
        card_id: z.string().describe('Card ID to activate'),
        activation_code: z.string().describe('Activation code printed on the card carrier'),
        pin: z.string().describe('PIN to set for the card (transmitted as plaintext through the MCP channel)'),
        no_pin_payment_amount: z.number().optional().describe('Maximum amount allowed for no-PIN contactless payments'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { on_behalf_of, ...rest } = p
        return toolOk(await client.issuing.cards.activate(rest as unknown as Parameters<typeof client.issuing.cards.activate>[0], reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('issuing_card_assign',
    {
      description: 'Assign a physical card to a cardholder.',
      inputSchema: {
        cardholder_id: z.string().describe('Cardholder ID to assign the card to'),
        card_number: z.string().describe('Full card number to assign'),
        card_currency: z.string().describe('ISO 4217 currency for the card'),
        card_mode: z.enum(['SINGLE', 'SHARE']).describe('SINGLE: card has dedicated balance; SHARE: card shares issuing account balance'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { on_behalf_of, ...rest } = p
        return toolOk(await client.issuing.cards.assign(rest as unknown as Parameters<typeof client.issuing.cards.assign>[0], reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('issuing_card_create_pan_token',
    { description: 'Create a PAN token for secure card display.', inputSchema: { id: z.string().describe('Card ID'), on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.issuing.cards.createPanToken(p.id, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('issuing_card_get_secure_iframe_url',
    {
      description: 'Get a secure iframe URL for displaying sensitive card details (PAN, CVV, expiry) in a browser.',
      inputSchema: {
        id: z.string().describe('Card ID'),
        lang: z.string().optional().describe('Language code for the iframe UI, e.g. "en"'),
        styles: z.record(z.record(z.string())).optional().describe('CSS style overrides for iframe elements, e.g. { ".card-number": { "color": "#fff" } }'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { id, on_behalf_of, lang, styles } = p
        const opts = (lang !== undefined || styles !== undefined) ? { lang, styles } : undefined
        return toolOk(await client.issuing.cards.getSecureIframeUrl(id, opts, reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  // ─── Transactions ────────────────────────────────────────────────────────────

  server.registerTool('issuing_transaction_list',
    {
      description: 'List issuing card transactions.',
      inputSchema: {
        page_size: pageSize, page_number: pageNumber,
        card_id: z.string().optional().describe('Filter by card ID'),
        start_time: z.string().optional().describe('Start time ISO 8601'),
        end_time: z.string().optional().describe('End time ISO 8601'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try { return toolOk(await client.issuing.transactions.list({ page_size: p.page_size, page_number: p.page_number, card_id: p.card_id, start_time: p.start_time, end_time: p.end_time }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('issuing_transaction_retrieve',
    { description: 'Retrieve an issuing transaction by ID.', inputSchema: { id: z.string().describe('Transaction ID'), on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.issuing.transactions.retrieve(p.id, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  // ─── Products ────────────────────────────────────────────────────────────────

  server.registerTool('issuing_product_list',
    { description: 'List issuing card products.', inputSchema: { page_size: pageSize, page_number: pageNumber, on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.issuing.products.list({ page_size: p.page_size, page_number: p.page_number }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  // ─── Transfers ───────────────────────────────────────────────────────────────

  server.registerTool('issuing_transfer_create',
    {
      description: 'Create an issuing transfer between accounts.',
      inputSchema: {
        source_account_id: z.string().describe('Source account ID to debit'),
        destination_account_id: z.string().describe('Destination account ID to credit'),
        currency: z.string().describe('ISO 4217 currency code'),
        amount: z.number().describe('Transfer amount as a number, e.g. 1 (not a string).'),
        remark: z.string().optional().describe('Optional remark or description for the transfer'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { on_behalf_of, ...rest } = p
        return toolOk(await client.issuing.transfers.create(rest as unknown as Parameters<typeof client.issuing.transfers.create>[0], reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('issuing_transfer_retrieve',
    { description: 'Retrieve an issuing transfer by ID.', inputSchema: { id: z.string().describe('Transfer ID'), on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.issuing.transfers.retrieve(p.id, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  // ─── Reports ─────────────────────────────────────────────────────────────────

  server.registerTool('issuing_report_create',
    {
      description: 'Create an issuing report.',
      inputSchema: {
        report_type: z.string().describe('Report type, e.g. "SETTLEMENT"'),
        start_time: z.string().describe('Report start time, ISO 8601'),
        end_time: z.string().describe('Report end time, ISO 8601'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { on_behalf_of, ...rest } = p
        return toolOk(await client.issuing.reports.create(rest as unknown as Parameters<typeof client.issuing.reports.create>[0], reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('issuing_report_download',
    { description: 'Download an issuing report as base64.', inputSchema: { id: z.string().describe('Report ID'), on_behalf_of: onBehalfOf } },
    async (p) => {
      try {
        const buffer = await client.issuing.reports.download(p.id, reqOpts(p.on_behalf_of))
        const base64 = Buffer.from(buffer).toString('base64')
        return toolOk({ base64_content: base64 })
      }
      catch (err) { return toolError(err) }
    }
  )
}
