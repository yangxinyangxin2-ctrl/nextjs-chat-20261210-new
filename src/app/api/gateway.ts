const DEFAULT_GATEWAY_MODEL = '@iga/dola-seed-evolving';

export function getGatewayConfig() {
  // const baseURL = process.env.AI_GATEWAY_BASE_URL?.trim().replace(/\/+$/, '');
  const baseURL = process.env.AI_GATEWAY_BASE_URL
  ?.trim()
  .replace(/^https:\/\//i, 'http://')
  .replace(/\/+$/, '');
  const apiKey = process.env.AI_GATEWAY_API_KEY?.trim();

  if (!baseURL || !apiKey) {
    return null;
  }

  const defaultModel = process.env.AI_GATEWAY_MODEL?.trim() || DEFAULT_GATEWAY_MODEL;
  return { baseURL, apiKey, defaultModel };
}

export const gatewayConfigError =
  'Please configure AI_GATEWAY_BASE_URL and AI_GATEWAY_API_KEY.';
