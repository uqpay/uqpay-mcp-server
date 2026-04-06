import { z } from 'zod'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { UQPayClient } from '@uqpay/sdk'
import { toolOk, toolError, reqOpts } from './utils.js'

const onBehalfOf = z.string().optional().describe(
  'Sub-account ID to act on behalf of. Pass the short account ID (e.g. "CB4488338944") to operate on a sub-account; omit to operate on the master account.'
)

export function registerConnectTools(server: McpServer, client: UQPayClient): void {
  server.registerTool(
    'connect_account_create',
    {
      description: 'Create a new Banking account. This is the legacy single-account creation endpoint; prefer connect_account_create_sub for sub-account creation.',
      inputSchema: {
        entity_type: z.enum(['INDIVIDUAL', 'COMPANY']).describe('Entity type'),
        name: z.string().describe('Account display name'),
        contact_details: z.object({
          email: z.string(),
          phone: z.string(),
        }).describe('Contact email and phone'),
        tos_acceptance: z.object({
          ip: z.string().describe('IP address of the user accepting ToS'),
          date: z.string().describe('ISO 8601 date of acceptance'),
          user_agent: z.string().describe('Browser user-agent string'),
        }).describe('Terms of service acceptance'),
        // INDIVIDUAL-only
        person_details: z.object({
          first_name_english: z.string(),
          last_name_english: z.string(),
          first_name: z.string().optional(),
          last_name: z.string().optional(),
          local_name: z.string().optional().describe('Name in local language'),
          nationality: z.string().describe('ISO 3166-1 alpha-2 country code'),
          date_of_birth: z.string().describe('YYYY-MM-DD'),
          tax_number: z.string().optional().describe('Tax identification number'),
          internationally: z.union([z.literal(0), z.literal(1)]).describe('0=No, 1=Yes'),
          banking_currencies: z.array(z.string()).describe('ISO 4217 currency codes'),
          banking_countries: z.array(z.string()).describe('ISO 3166-1 alpha-2 country codes'),
          monthly_estimated_revenue: z.object({
            amount: z.enum(['TM001', 'TM002', 'TM003', 'TM004', 'TM005']),
            currency: z.string(),
          }),
          account_purpose: z.array(z.enum(['PURCHASE', 'BILL_PAYMENT', 'EDUCATIONAL_EXPENSES', 'PERSONAL_REMITTANCE', 'LOAN_REPAYMENT', 'INVESTMENT', 'CHARITABLE_DONATION', 'OTHERS'])),
          other_purpose: z.string().optional(),
          identification: z.object({
            type: z.enum(['PASSPORT', 'NATIONAL_ID', 'DRIVERS_LICENSE']),
            id_number: z.string(),
            remark: z.string().optional().describe('Additional remark for the identification document'),
            citizenship_status: z.enum(['non_resident', 'singapore_citizen', 'permanent_resident']).optional(),
            documents: z.object({ front: z.string().optional(), front_file_id: z.string().optional(), back: z.string().optional(), back_file_id: z.string().optional() }),
          }),
        }).optional().describe('Required when entity_type=INDIVIDUAL'),
        residential_address: z.object({
          line1: z.string(),
          line2: z.string().optional(),
          city: z.string(),
          state: z.string().optional(),
          postal_code: z.string(),
          country: z.string().optional(),
        }).optional().describe('Required when entity_type=INDIVIDUAL'),
        // COMPANY-only
        country: z.string().optional().describe('ISO 3166-1 alpha-2 country of incorporation. Required when entity_type=COMPANY'),
        business_details: z.object({
          legal_entity_name: z.string().optional(),
          legal_entity_name_english: z.string(),
          incorporation_date: z.string().describe('YYYY-MM-DD'),
          registration_number: z.string(),
          business_structure: z.enum(['SOLE_PROPRIETOR', 'LIMITED_COMPANY', 'PARTNERSHIP', 'LISTED', 'OTHERS']),
          product_description: z.string(),
          merchant_category_code: z.string().describe('4-digit MCC'),
          estimated_worker_count: z.enum(['BS001', 'BS002', 'BS003', 'BS004', 'BS005']),
          monthly_estimated_revenue: z.object({ amount: z.enum(['TM001', 'TM002', 'TM003', 'TM004', 'TM005']), currency: z.string() }),
          account_purpose: z.array(z.enum(['COLLECTION', 'PAYOUT', 'CONVERT_FUNDS', 'CARD_ISSUING', 'PAYMENT', 'USE_API'])),
          website_url: z.string().optional(),
        }).optional().describe('Required when entity_type=COMPANY'),
        registration_address: z.object({
          line1: z.string(), line2: z.string().optional(), city: z.string(), state: z.string().optional(), postal_code: z.string(),
        }).optional().describe('Required when entity_type=COMPANY'),
        business_address: z.array(z.object({
          line1: z.string(), line2: z.string().optional(), city: z.string(), state: z.string().optional(), postal_code: z.string(), country: z.string().optional(),
        })).optional().describe('Required when entity_type=COMPANY'),
        representatives: z.array(z.object({
          roles: z.enum(['DIRECTOR', 'BENEFICIAL_OWNER', 'DIRECTOR_BENEFICIAL_OWNER', 'AUTHORISED_PERSON']),
          first_name: z.string(), last_name: z.string(), nationality: z.string(),
          date_of_birth: z.string().describe('YYYY-MM-DD'),
          share_percentage: z.string().optional(),
          identification: z.object({ type: z.enum(['PASSPORT', 'NATIONAL_ID', 'DRIVERS_LICENSE']), id_number: z.string(), documents: z.object({ front: z.string().optional(), front_file_id: z.string().optional(), back: z.string().optional(), back_file_id: z.string().optional() }) }),
          residential_address: z.object({ line1: z.string(), city: z.string(), postal_code: z.string(), state: z.string().optional(), country: z.string().optional() }),
          as_applicant: z.boolean(),
          other_documentation: z.array(z.object({
            type: z.enum(['PROOF_OF_ADDRESS', 'OTHERS']),
            documents: z.array(z.object({ file: z.string().optional(), file_id: z.string().optional() })).optional(),
          })).optional().describe('Additional supporting documents for this representative'),
        })).optional().describe('Required when entity_type=COMPANY'),
        documents: z.array(z.object({
          type: z.string().describe('Document type'),
          front: z.string().optional(), front_file_id: z.string().optional(),
          back: z.string().optional(), back_file_id: z.string().optional(),
        })).describe('KYC documents (required by SDK)'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (params) => {
      try {
        const { on_behalf_of, ...rest } = params
        const result = await client.account.accounts.create(
          rest as unknown as Parameters<typeof client.account.accounts.create>[0],
          reqOpts(on_behalf_of)
        )
        return toolOk(result)
      } catch (err) {
        return toolError(err)
      }
    }
  )

  server.registerTool(
    'connect_account_create_sub',
    {
      description: 'Create a new sub-account (Banking, Acquiring, or Issuing).',
      inputSchema: {
        business_type: z.enum(['BANKING', 'ACQUIRING', 'ISSUING']).describe('Type of sub-account'),
        entity_type: z.enum(['COMPANY', 'INDIVIDUAL']).describe('Entity type'),
        nickname: z.string().optional().describe('Optional display name for the sub-account'),
        inherit: z.union([z.literal(1), z.literal(-1)]).optional().describe('1=inherit settings from master, -1=do not inherit. Required for COMPANY entity_type'),
        // COMPANY fields
        company_info: z.object({
          legal_business_name: z.string(),
          legal_business_name_english: z.string(),
          country_of_incorporation: z.string().describe('ISO 3166-1 alpha-2'),
          company_type: z.enum(['SOLE_PROPRIETOR', 'LIMITED_COMPANY', 'PARTNERSHIP']),
          phone_number: z.string(),
          email_address: z.string(),
          company_registration_number: z.string(),
          tax_type: z.string().optional(),
          tax_number: z.string().optional(),
          incorparate_date: z.string().describe('YYYY-MM-DD'),
          certification_of_incorporation: z.array(z.string()).describe('File IDs'),
        }).optional().describe('Required when entity_type=COMPANY'),
        company_address: z.object({
          street_address: z.string(), apartment_suite_or_floor: z.string().optional(),
          city: z.string(), state: z.string().optional(), postal_code: z.string(), country: z.string().optional(),
        }).optional().describe('Required when entity_type=COMPANY'),
        // INDIVIDUAL fields
        individual_info: z.object({
          first_name_english: z.string(),
          last_name_english: z.string(),
          name_in_other_language: z.string().optional(),
          nationality: z.string().describe('ISO 3166-1 alpha-2'),
          tax_number: z.string().optional(),
          phone_number: z.string(),
          email_address: z.string(),
          date_of_birth: z.string().describe('YYYY-MM-DD'),
          country_or_territory: z.string(),
          street_address: z.string(),
          city: z.string(),
          state: z.string().optional(),
          postal_code: z.string(),
        }).optional().describe('Required when entity_type=INDIVIDUAL'),
        identity_verification: z.object({
          identification_type: z.enum(['PASSPORT', 'NATIONAL_ID', 'DRIVING_LICENSE']),
          identification_value: z.string(),
          identity_docs: z.array(z.string()).describe('File IDs'),
        }).optional().describe('Required when entity_type=INDIVIDUAL'),
        // Common optional fields
        business_details: z.object({
          country_or_territory: z.string(),
          street_address: z.string(),
          city: z.string(),
          state: z.string().optional(),
          postal_code: z.string(),
          industry: z.string(),
          turnover_monthly: z.string().describe('Monthly turnover range code, e.g. "TM001"'),
          number_of_employee: z.string().describe('Employee count range code, e.g. "BS001"'),
          website_url: z.string().optional(),
          company_description: z.string().optional(),
          account_purpose: z.array(z.string()).optional(),
          banking_currencies: z.array(z.string()).optional(),
          banking_countries: z.array(z.string()).optional(),
        }).optional(),
        ownership_details: z.object({
          representatives: z.array(z.object({
            legal_first_name_english: z.string(),
            legal_last_name_english: z.string(),
            name_in_other_language: z.string().optional(),
            email_address: z.string(),
            is_applicant: z.enum(['0', '1']).describe('0=No, 1=Yes'),
            job_title: z.string(),
            ownership_percentage: z.number().optional(),
            nationality: z.string().describe('ISO 3166-1 alpha-2'),
            tax_number: z.string().optional(),
            phone_number: z.string(),
            date_of_birth: z.string().describe('YYYY-MM-DD'),
            country_or_territory: z.string(),
            street_address: z.string(),
            city: z.string(),
            state: z.string().optional(),
            apartment_suite_or_floor: z.string().optional(),
            postal_code: z.string(),
            identification_type: z.enum(['PASSPORT', 'NATIONAL_ID', 'DRIVING_LICENSE']),
            identification_value: z.string(),
            identity_docs: z.array(z.string()).describe('File IDs for identity documents'),
            other_documents: z.array(z.object({ type: z.string(), doc_str: z.string() })).optional(),
          })).optional().describe('Company directors and beneficial owners'),
          shareholder_docs: z.array(z.string()).optional().describe('File IDs for shareholder register documents'),
        }).optional().describe('Required for COMPANY: ownership structure and representative details'),
        expected_activity: z.object({
          account_purpose: z.array(z.string()).optional().describe('Expected account usage purposes'),
          banking_countries: z.array(z.string()).optional().describe('Expected transaction countries (ISO 3166-1 alpha-2)'),
          banking_currencies: z.array(z.string()).optional().describe('Expected transaction currencies (ISO 4217)'),
        }).optional().describe('Expected account activity'),
        additional_documents: z.object({
          required_docs: z.array(z.object({
            profile_key: z.string().describe('Document profile key from connect_account_get_additional_docs'),
            doc_str: z.string().describe('Base64 encoded document'),
          })).optional(),
          option_docs: z.array(z.object({
            profile_key: z.string().describe('Document profile key from connect_account_get_additional_docs'),
            doc_str: z.string().describe('Base64 encoded document'),
          })).optional(),
        }).optional().describe('KYC documents. Use connect_account_get_additional_docs to get required profile keys.'),
        tos_acceptance: z.object({
          ip: z.string(),
          date: z.string().describe('ISO 8601 datetime'),
          user_agent: z.string(),
        }).optional(),
        on_behalf_of: onBehalfOf,
      },
    },
    async (params) => {
      try {
        const { on_behalf_of, ...rest } = params
        const result = await client.account.subAccounts.create(
          rest as unknown as Parameters<typeof client.account.subAccounts.create>[0],
          reqOpts(on_behalf_of)
        )
        return toolOk(result)
      } catch (err) {
        return toolError(err)
      }
    }
  )

  server.registerTool(
    'connect_account_list',
    {
      description: 'List all connected accounts.',
      inputSchema: {
        page_size: z.number().int().min(1).max(100).default(20).describe('Results per page (default: 20)'),
        page_number: z.number().int().min(1).default(1).describe('Page number, 1-based (default: 1)'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (params) => {
      try {
        const result = await client.account.accounts.list(
          { page_size: params.page_size, page_number: params.page_number },
          reqOpts(params.on_behalf_of)
        )
        return toolOk(result)
      } catch (err) {
        return toolError(err)
      }
    }
  )

  server.registerTool(
    'connect_account_retrieve',
    {
      description: 'Retrieve a single account by ID.',
      inputSchema: {
        id: z.string().describe('Account ID'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (params) => {
      try {
        const result = await client.account.accounts.retrieve(params.id, reqOpts(params.on_behalf_of))
        return toolOk(result)
      } catch (err) {
        return toolError(err)
      }
    }
  )

  server.registerTool(
    'connect_account_get_additional_docs',
    {
      description: 'Get required and optional KYC documents for a given country and business code.',
      inputSchema: {
        country: z.string().describe('ISO 3166-1 alpha-2 country code, e.g. "HK"'),
        business_code: z.string().describe('Business code, e.g. "BANKING", "ACQUIRING", "ISSUING"'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (params) => {
      try {
        const result = await client.account.additionalDocs.get(
          { country: params.country, business_code: params.business_code },
          reqOpts(params.on_behalf_of)
        )
        return toolOk(result)
      } catch (err) {
        return toolError(err)
      }
    }
  )
}
