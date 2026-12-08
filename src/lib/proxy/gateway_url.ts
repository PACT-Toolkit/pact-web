const GATEWAY_DEFAULT_URL = 'http://localhost:8110';

export const getGatewayBaseUrl = (): string =>
  process.env.PACT_GATEWAY_URL ?? GATEWAY_DEFAULT_URL;
