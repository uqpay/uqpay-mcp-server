import type { RequestOptions } from '@uqpay/sdk'

export function toolOk(data: unknown) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
  }
}

export function toolError(err: unknown) {
  let msg: string
  if (err instanceof Error) {
    const e = err as Error & { code?: string }
    msg = e.code ? `Error [${e.code}]: ${e.message}` : `Error: ${e.message}`
  } else {
    msg = `Error: ${String(err)}`
  }
  return {
    content: [{ type: 'text' as const, text: msg }],
    isError: true as const,
  }
}

/** Build RequestOptions with x-on-behalf-of header if provided. */
export function reqOpts(onBehalfOf?: string): RequestOptions | undefined {
  if (!onBehalfOf) return undefined
  return { headers: { 'x-on-behalf-of': onBehalfOf } }
}
