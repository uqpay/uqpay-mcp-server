import { z } from 'zod'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { UQPayClient } from '@uqpay/sdk'
import { toolOk, toolError, reqOpts } from './utils.js'

const onBehalfOf = z.string().optional().describe(
  'Sub-account ID to act on behalf of. Pass the short account ID (e.g. "CB4488338944") to operate on a sub-account; omit to operate on the master account.'
)
const pageSize = z.number().int().min(1).max(100).default(20).describe('Results per page (default: 20)')
const pageNumber = z.number().int().min(1).default(1).describe('Page number, 1-based (default: 1)')

export function registerBankingTools(server: McpServer, client: UQPayClient): void {

  // ─── Virtual Accounts ───────────────────────────────────────────────────────

  server.registerTool('banking_virtual_account_list',
    {
      description: 'List virtual accounts.',
      inputSchema: {
        page_size: pageSize, page_number: pageNumber,
        currency: z.string().optional().describe('Filter by currency, e.g. "USD"'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try { return toolOk(await client.banking.virtualAccounts.list({ page_size: p.page_size, page_number: p.page_number, currency: p.currency }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('banking_virtual_account_create',
    {
      description: 'Create a virtual account.',
      inputSchema: {
        currency: z.string().describe('ISO 4217 currency code, e.g. "USD"'),
        payment_method: z.enum(['LOCAL', 'SWIFT']).optional().describe('Payment method for the virtual account'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { on_behalf_of, ...rest } = p
        return toolOk(await client.banking.virtualAccounts.create(rest, reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  // ─── Balances ───────────────────────────────────────────────────────────────

  server.registerTool('banking_balance_retrieve',
    { description: 'Retrieve balance for a specific currency.', inputSchema: { currency: z.string().describe('ISO 4217 currency code, e.g. "USD"'), on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.banking.balances.retrieve(p.currency, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('banking_balance_list',
    { description: 'List all balances.', inputSchema: { page_size: pageSize, page_number: pageNumber, on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.banking.balances.list({ page_size: p.page_size, page_number: p.page_number }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('banking_balance_transaction_list',
    {
      description: 'List balance transactions.',
      inputSchema: {
        page_size: pageSize, page_number: pageNumber,
        start_time: z.string().optional().describe('Start time ISO 8601'),
        end_time: z.string().optional().describe('End time ISO 8601'),
        currency: z.string().optional().describe('Filter by currency'),
        transaction_type: z.string().optional().describe('Filter by transaction type'),
        transaction_status: z.string().optional().describe('Filter by transaction status'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try { return toolOk(await client.banking.balances.listTransactions({ page_size: p.page_size, page_number: p.page_number, start_time: p.start_time, end_time: p.end_time, currency: p.currency, transaction_type: p.transaction_type, transaction_status: p.transaction_status }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  // ─── Transfers ──────────────────────────────────────────────────────────────

  server.registerTool('banking_transfer_create',
    {
      description: 'Create a banking transfer between accounts.',
      inputSchema: {
        source_account_id: z.string().describe('Source account ID'),
        target_account_id: z.string().describe('Target account ID'),
        currency: z.string().describe('ISO 4217 currency code'),
        amount: z.string().describe('Transfer amount as decimal string, e.g. "100.00". Must be a string, not a number.'),
        reason: z.string().describe('Reason for the transfer'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try { return toolOk(await client.banking.transfers.create({ source_account_id: p.source_account_id, target_account_id: p.target_account_id, currency: p.currency, amount: p.amount, reason: p.reason }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('banking_transfer_list',
    {
      description: 'List banking transfers.',
      inputSchema: {
        page_size: pageSize, page_number: pageNumber,
        start_time: z.string().optional().describe('Start time ISO 8601'),
        end_time: z.string().optional().describe('End time ISO 8601'),
        transfer_status: z.enum(['completed', 'failed']).optional().describe('Filter by transfer status'),
        currency: z.string().optional().describe('Filter by currency'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try { return toolOk(await client.banking.transfers.list({ page_size: p.page_size, page_number: p.page_number, start_time: p.start_time, end_time: p.end_time, transfer_status: p.transfer_status, currency: p.currency }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('banking_transfer_retrieve',
    { description: 'Retrieve a banking transfer by ID.', inputSchema: { id: z.string().describe('Transfer ID'), on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.banking.transfers.retrieve(p.id, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  // ─── Deposits ───────────────────────────────────────────────────────────────

  server.registerTool('banking_deposit_list',
    {
      description: 'List banking deposits.',
      inputSchema: {
        page_size: pageSize, page_number: pageNumber,
        start_time: z.string().optional().describe('Start time ISO 8601'),
        end_time: z.string().optional().describe('End time ISO 8601'),
        status: z.enum(['PENDING', 'COMPLETED', 'FAILED']).optional().describe('Filter by status'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try { return toolOk(await client.banking.deposits.list({ page_size: p.page_size, page_number: p.page_number, start_time: p.start_time, end_time: p.end_time, status: p.status }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('banking_deposit_retrieve',
    { description: 'Retrieve a banking deposit by ID.', inputSchema: { id: z.string().describe('Deposit ID'), on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.banking.deposits.retrieve(p.id, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  // ─── Conversions ────────────────────────────────────────────────────────────

  server.registerTool('banking_conversion_create_quote',
    {
      description: 'Create a conversion quote and lock in an exchange rate. The conversion_date must be a valid settlement date — call banking_conversion_list_dates first if you do not already have one. Returns a quote_id to use in banking_conversion_create.',
      inputSchema: {
        sell_currency: z.string().describe('Currency to sell'),
        buy_currency: z.string().describe('Currency to buy'),
        conversion_date: z.string().describe('Settlement date, e.g. "2024-01-15"'),
        sell_amount: z.string().optional().describe('Amount to sell. Provide exactly one of sell_amount or buy_amount.'),
        buy_amount: z.string().optional().describe('Amount to buy. Provide exactly one of sell_amount or buy_amount.'),
        transaction_type: z.string().optional().describe('Transaction type'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try { return toolOk(await client.banking.conversions.createQuote({ sell_currency: p.sell_currency, buy_currency: p.buy_currency, conversion_date: p.conversion_date, sell_amount: p.sell_amount, buy_amount: p.buy_amount, transaction_type: p.transaction_type }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('banking_conversion_create',
    {
      description: 'Create a currency conversion from an existing quote. Requires a quote_id from banking_conversion_create_quote. If you do not have a valid conversion_date, call banking_conversion_list_dates first — the API only accepts specific settlement dates and will reject arbitrary dates with "conversion date is invalid".',
      inputSchema: {
        quote_id: z.string().describe('Quote ID obtained from banking_conversion_create_quote'),
        buy_currency: z.string().describe('Currency to buy (ISO 4217)'),
        sell_currency: z.string().describe('Currency to sell (ISO 4217)'),
        conversion_date: z.string().describe('Settlement date, e.g. "2024-01-15"'),
        buy_amount: z.string().optional().describe('Amount to buy. Provide exactly one of sell_amount or buy_amount.'),
        sell_amount: z.string().optional().describe('Amount to sell. Provide exactly one of sell_amount or buy_amount.'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { on_behalf_of, ...rest } = p
        return toolOk(await client.banking.conversions.create(rest as unknown as Parameters<typeof client.banking.conversions.create>[0], reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('banking_conversion_list',
    { description: 'List currency conversions.', inputSchema: { page_size: pageSize, page_number: pageNumber, on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.banking.conversions.list({ page_size: p.page_size, page_number: p.page_number }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('banking_conversion_retrieve',
    { description: 'Retrieve a conversion by ID.', inputSchema: { id: z.string().describe('Conversion ID'), on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.banking.conversions.retrieve(p.id, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('banking_conversion_list_dates',
    {
      description: 'List available conversion settlement dates.',
      inputSchema: {
        currency_from: z.string().describe('Source currency (sell currency)'),
        currency_to: z.string().describe('Target currency (buy currency)'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try { return toolOk(await client.banking.conversions.listDates({ currency_from: p.currency_from, currency_to: p.currency_to }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  // ─── Beneficiaries ──────────────────────────────────────────────────────────

  server.registerTool('banking_beneficiary_create',
    {
      description: 'Create a beneficiary.',
      inputSchema: {
        entity_type: z.enum(['INDIVIDUAL', 'COMPANY']).describe('Beneficiary entity type'),
        payment_method: z.enum(['LOCAL', 'SWIFT']).describe('Payment method'),
        bank_details: z.object({
          bank_name: z.string().describe('Bank name'),
          bank_address: z.string().describe('Bank address'),
          bank_country_code: z.string().describe('ISO 3166-1 alpha-2 bank country code'),
          account_holder: z.string().describe('Account holder name'),
          account_currency_code: z.string().describe('ISO 4217 account currency code'),
          account_number: z.string().optional().describe('Bank account number'),
          iban: z.string().optional().describe('IBAN'),
          swift_code: z.string().optional().describe('SWIFT/BIC code'),
          clearing_system: z.string().optional().describe('Clearing system identifier'),
          routing_code_type1: z.string().optional().describe('First routing code type'),
          routing_code_value1: z.string().optional().describe('First routing code value'),
          routing_code_type2: z.string().optional().describe('Second routing code type'),
          routing_code_value2: z.string().optional().describe('Second routing code value'),
        }).describe('Bank details'),
        address: z.object({
          country: z.string().describe('ISO 3166-1 alpha-2 country code'),
          city: z.string().describe('City'),
          street_address: z.string().describe('Street address'),
          postal_code: z.string().describe('Postal/ZIP code'),
          state: z.string().describe('State or province'),
          nationality: z.string().optional().describe('ISO 3166-1 alpha-2 nationality'),
        }).describe('Beneficiary address'),
        email: z.string().optional().describe('Beneficiary email address'),
        nickname: z.string().optional().describe('Display name for the beneficiary'),
        // INDIVIDUAL fields
        first_name: z.string().optional().describe('First name (required for INDIVIDUAL)'),
        last_name: z.string().optional().describe('Last name (required for INDIVIDUAL)'),
        id_number: z.string().optional().describe('ID number (for INDIVIDUAL)'),
        // COMPANY fields
        company_name: z.string().optional().describe('Company name (required for COMPANY)'),
        additional_info: z.object({
          organization_code: z.string().optional(),
          proxy_id: z.string().optional(),
          id_type: z.string().optional(),
          id_number: z.string().optional(),
          tax_id: z.string().optional(),
          msisdn: z.string().optional().describe('Mobile number'),
        }).optional().describe('Additional beneficiary information'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { on_behalf_of, ...rest } = p
        return toolOk(await client.banking.beneficiaries.create(rest as unknown as Parameters<typeof client.banking.beneficiaries.create>[0], reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('banking_beneficiary_list',
    {
      description: 'List beneficiaries.',
      inputSchema: {
        page_size: pageSize, page_number: pageNumber,
        entity_type: z.enum(['INDIVIDUAL', 'COMPANY']).optional().describe('Filter by entity type'),
        nickname: z.string().optional().describe('Filter by nickname'),
        currency: z.string().optional().describe('Filter by currency'),
        company_name: z.string().optional().describe('Filter by company name'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try { return toolOk(await client.banking.beneficiaries.list({ page_size: p.page_size, page_number: p.page_number, entity_type: p.entity_type, nickname: p.nickname, currency: p.currency, company_name: p.company_name }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('banking_beneficiary_retrieve',
    { description: 'Retrieve a beneficiary by ID.', inputSchema: { id: z.string().describe('Beneficiary ID'), on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.banking.beneficiaries.retrieve(p.id, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('banking_beneficiary_update',
    {
      description: 'Update a beneficiary.',
      inputSchema: {
        id: z.string().describe('Beneficiary ID'),
        entity_type: z.enum(['INDIVIDUAL', 'COMPANY']).describe('Beneficiary entity type (required by API even for partial updates)'),
        payment_method: z.enum(['LOCAL', 'SWIFT']).describe('Payment method (required by API even for partial updates)'),
        bank_details: z.object({
          bank_name: z.string().describe('Bank name'),
          bank_address: z.string().describe('Bank address'),
          bank_country_code: z.string().describe('ISO 3166-1 alpha-2 bank country code'),
          account_holder: z.string().describe('Account holder name'),
          account_currency_code: z.string().describe('ISO 4217 account currency code (required by API)'),
          account_number: z.string().optional(),
          iban: z.string().optional(),
          swift_code: z.string().optional(),
          clearing_system: z.string().optional(),
          routing_code_type1: z.string().optional(),
          routing_code_value1: z.string().optional(),
          routing_code_type2: z.string().optional(),
          routing_code_value2: z.string().optional(),
        }).describe('Bank details (required by API even for partial updates)'),
        address: z.object({
          country: z.string(), city: z.string(), street_address: z.string(),
          postal_code: z.string(), state: z.string(), nationality: z.string().optional(),
        }).optional().describe('Beneficiary address'),
        email: z.string().optional(),
        nickname: z.string().optional(),
        first_name: z.string().optional().describe('First name (INDIVIDUAL)'),
        last_name: z.string().optional().describe('Last name (INDIVIDUAL)'),
        company_name: z.string().optional().describe('Company name (COMPANY)'),
        id_number: z.string().optional(),
        additional_info: z.object({
          organization_code: z.string().optional(),
          proxy_id: z.string().optional(),
          id_type: z.string().optional(),
          id_number: z.string().optional(),
          tax_id: z.string().optional(),
          msisdn: z.string().optional(),
        }).optional(),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { id, on_behalf_of, ...rest } = p
        return toolOk(await client.banking.beneficiaries.update(id, rest as Parameters<typeof client.banking.beneficiaries.update>[1], reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('banking_beneficiary_delete',
    { description: 'Delete a beneficiary.', inputSchema: { id: z.string().describe('Beneficiary ID'), on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.banking.beneficiaries.delete(p.id, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('banking_beneficiary_check',
    {
      description: 'Validate a beneficiary before creation.',
      inputSchema: {
        entity_type: z.enum(['INDIVIDUAL', 'COMPANY']).describe('Beneficiary entity type'),
        account_number: z.string().describe('Bank account number to validate'),
        payment_method: z.enum(['LOCAL', 'SWIFT']).describe('Payment method'),
        currency: z.string().describe('ISO 4217 currency code'),
        bank_country_code: z.string().describe('ISO 3166-1 alpha-2 bank country code'),
        first_name: z.string().optional().describe('First name (for INDIVIDUAL)'),
        last_name: z.string().optional().describe('Last name (for INDIVIDUAL)'),
        company_name: z.string().optional().describe('Company name (for COMPANY)'),
        clearing_system: z.string().optional().describe('Clearing system identifier'),
        iban: z.string().optional().describe('IBAN'),
        additional_info: z.record(z.unknown()).optional().describe('Additional validation parameters'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { on_behalf_of, ...rest } = p
        return toolOk(await client.banking.beneficiaries.check(rest as unknown as Parameters<typeof client.banking.beneficiaries.check>[0], reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  // ─── Payment Methods ────────────────────────────────────────────────────────

  server.registerTool('banking_payment_method_list',
    {
      description: 'List available payment methods for a given currency and country.',
      inputSchema: {
        currency: z.string().describe('ISO 4217 currency code, e.g. "SGD"'),
        country: z.string().describe('ISO 3166-1 alpha-2 country code, e.g. "SG"'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { on_behalf_of, ...rest } = p
        return toolOk(await client.banking.paymentMethods.list(rest, reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  // ─── Payouts ────────────────────────────────────────────────────────────────

  server.registerTool('banking_payout_create',
    {
      description: 'Create a banking payout to a beneficiary. Requires a beneficiary_id — call banking_beneficiary_create first if none exists. Use banking_payment_method_list to confirm supported payment methods for the target country/currency.',
      inputSchema: {
        beneficiary_id: z.string().describe('Beneficiary ID to pay out to. Call banking_beneficiary_create first if none exists.'),
        source_currency: z.string().describe('Source currency (ISO 4217) to debit from your account'),
        amount: z.string().describe('Payout amount as decimal string, e.g. "100.00". Must be a string, not a number.'),
        currency: z.string().describe('Destination currency (ISO 4217) the beneficiary receives'),
        purpose_code: z.enum([
          'AUDIO_VISUAL_SERVICES', 'BILL_PAYMENT', 'BUSINESS_EXPENSES', 'CONSTRUCTION',
          'DONATION_CHARITABLE_CONTRIBUTION', 'EDUCATION_TRAINING', 'FAMILY_SUPPORT',
          'FREIGHT', 'GOODS_PURCHASED', 'INVESTMENT_CAPITAL', 'INVESTMENT_PROCEEDS',
          'LIVING_EXPENSES', 'LOAN_CREDIT_REPAYMENT', 'MEDICAL_SERVICES', 'PENSION',
          'PERSONAL_REMITTANCE', 'PROFESSIONAL_BUSINESS_SERVICES', 'REAL_ESTATE',
          'TAXES', 'TECHNICAL_SERVICES', 'TRANSFER_TO_OWN_ACCOUNT', 'TRAVEL', 'WAGES_SALARY',
        ]).describe('Purpose code for the payout'),
        fee_paid_by: z.enum(['OURS', 'SHARED']).describe('Who pays the transfer fee: OURS=sender, SHARED=split'),
        payout_reason: z.string().optional().describe('Additional reason or description for the payout'),
        reference: z.string().optional().describe('Your internal reference for this payout'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try {
        const { on_behalf_of, ...rest } = p
        return toolOk(await client.banking.payouts.create(rest as Parameters<typeof client.banking.payouts.create>[0], reqOpts(on_behalf_of)))
      }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('banking_payout_list',
    {
      description: 'List banking payouts.',
      inputSchema: {
        page_size: pageSize, page_number: pageNumber,
        payout_status: z.string().optional().describe('Filter by payout status'),
        start_time: z.string().optional().describe('Start time ISO 8601'),
        end_time: z.string().optional().describe('End time ISO 8601'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try { return toolOk(await client.banking.payouts.list({ page_size: p.page_size, page_number: p.page_number, payout_status: p.payout_status, start_time: p.start_time, end_time: p.end_time }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  server.registerTool('banking_payout_retrieve',
    { description: 'Retrieve a banking payout by ID.', inputSchema: { id: z.string().describe('Payout ID'), on_behalf_of: onBehalfOf } },
    async (p) => {
      try { return toolOk(await client.banking.payouts.retrieve(p.id, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )

  // ─── Exchange Rates ─────────────────────────────────────────────────────────

  server.registerTool('banking_exchange_rate_list',
    {
      description: 'List current exchange rates.',
      inputSchema: {
        currency_pairs: z.array(z.string()).optional().describe('Currency pairs, e.g. ["SGD/USD"]. Omit for all rates.'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (p) => {
      try { return toolOk(await client.banking.conversions.listCurrentRates({ currency_pairs: p.currency_pairs }, reqOpts(p.on_behalf_of))) }
      catch (err) { return toolError(err) }
    }
  )
}
