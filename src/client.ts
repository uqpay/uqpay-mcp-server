import { UQPayClient } from '@uqpay/sdk'

export function createClient(config: {
  apiKey: string
  clientId: string
  env: 'sandbox' | 'production'
}): UQPayClient {
  return new UQPayClient({
    apiKey: config.apiKey,
    clientId: config.clientId,
    environment: config.env,
  })
}
