'use client';

import {
  consensusThresholdLabel,
  requestTimeoutLabel,
  sandboxIsolationLabel,
  spotlightFormatLabel,
} from '@/src/app/gateway/domain/gateway_config';
import { useGatewayConfig } from '@/src/app/gateway/domain/use_gateway_config';
import { GatewayEnforcementControls } from '@/src/app/gateway/ui/GatewayEnforcementControls';
import { RefreshButton } from '@/src/components/refresh-button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card';
import { StatTile } from '@/src/framework/components/stat_tile';

export const GatewayEnforcementPanel = () => {
  const { config, error, isLoading, isValidating, mutate } = useGatewayConfig();

  return (
    <div
      className="flex flex-col gap-4"
      data-testid="gateway-enforcement-panel"
    >
      <Card>
        <CardHeader className="flex flex-col gap-1">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <CardTitle>Enforcement posture</CardTitle>
              <CardDescription>
                Live pipeline configuration from GET /v1/config. Classifier,
                vector filter, and consensus mode are writable below via the
                gateway&apos;s runtime enforcement API.
              </CardDescription>
            </div>
            <RefreshButton
              onRefresh={() => void mutate()}
              busy={isValidating}
            />
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {error && (
            <p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              Failed to load gateway config. Try refreshing in a moment.
            </p>
          )}

          {isLoading && !error && (
            <p className="text-sm text-muted-foreground">
              Loading enforcement posture…
            </p>
          )}

          {config && !error && (
            <div
              className="grid grid-cols-2 gap-4 sm:grid-cols-4"
              data-testid="gateway-config-grid"
            >
              <GatewayEnforcementControls config={config} mutate={mutate} />
              <StatTile
                size="sm"
                label="Consensus threshold"
                value={consensusThresholdLabel(config.consensusThreshold)}
              />
              <StatTile
                size="sm"
                label="Request timeout"
                value={requestTimeoutLabel(config.requestTimeoutSeconds)}
              />
              <StatTile
                size="sm"
                label="Sandbox"
                value={config.sandboxEnabled ? 'Enabled' : 'Disabled'}
              />
              <StatTile
                size="sm"
                label="Sandbox isolation"
                value={sandboxIsolationLabel(config.sandboxIsolation)}
              />
              <StatTile
                size="sm"
                label="Diagnostics"
                value={config.diagnosticsEnabled ? 'Enabled' : 'Disabled'}
              />
              <StatTile
                size="sm"
                label="Compliance shadow"
                value={config.complianceShadowEnabled ? 'Enabled' : 'Disabled'}
              />
              <StatTile
                size="sm"
                label="Spotlight format"
                value={spotlightFormatLabel(config.spotlightFormat)}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
