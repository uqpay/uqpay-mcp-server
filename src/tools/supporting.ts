import { z } from 'zod'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { UQPayClient } from '@uqpay/sdk'
import { toolOk, toolError, reqOpts } from './utils.js'

const onBehalfOf = z.string().optional().describe(
  'Sub-account ID to act on behalf of. Pass the short account ID (e.g. "CB4488338944") to operate on a sub-account; omit to operate on the master account.'
)

export function registerSupportingTools(server: McpServer, client: UQPayClient): void {
  server.registerTool(
    'supporting_file_upload',
    {
      description: 'Upload a file to UQPAY (max 20 MB). Supported formats: jpeg, png, jpg, doc, docx, pdf. Returns a file_id for use in other API calls.',
      inputSchema: {
        file_base64: z.string().describe('Base64-encoded file content'),
        filename: z.string().describe('Filename including extension, e.g. "passport.pdf"'),
        mime_type: z.string().optional().describe('MIME type, e.g. "application/pdf". Defaults to "application/octet-stream".'),
        notes: z.string().optional().describe('Optional notes to attach to the file'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (params) => {
      try {
        const bytes = Buffer.from(params.file_base64, 'base64')
        const result = await client.supporting.files.upload(
          bytes,
          {
            filename: params.filename,
            mimeType: params.mime_type ?? 'application/octet-stream',
            notes: params.notes,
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
    'supporting_file_get_download_links',
    {
      description: 'Get temporary download links for a list of file IDs.',
      inputSchema: {
        file_ids: z.array(z.string()).min(1).describe('Array of file IDs to get download links for'),
        on_behalf_of: onBehalfOf,
      },
    },
    async (params) => {
      try {
        const result = await client.supporting.files.downloadLinks(
          params.file_ids,
          reqOpts(params.on_behalf_of)
        )
        return toolOk(result)
      } catch (err) {
        return toolError(err)
      }
    }
  )
}
