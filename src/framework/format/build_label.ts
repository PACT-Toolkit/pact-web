export function buildLabel(engine: string, gatewayVersion: string): string {
  const hasGatewayVersion = Boolean(
    gatewayVersion && gatewayVersion.toLowerCase() !== 'unknown'
  );

  return hasGatewayVersion ? `${engine} · ${gatewayVersion}` : engine;
}
