import { type DB } from '@/mocks/data/dbFactory';
import {
  type CheckCausalSpanInfo,
  type CheckExternalRef,
  type CheckExternalRefInfo,
  type CheckExternalRefsInfo,
  type CheckSpotlightChunk,
  type CheckSpotlightInfo,
  CheckSpotlightInfoFormat,
} from '@/src/__codegen__/rest/check';
import { type ConfigConfigResponse } from '@/src/__codegen__/rest/config';

export const mockGatewayConfig = (
  overrides: Partial<ConfigConfigResponse>
): ConfigConfigResponse => ({
  classifierEnforceMode: 'enforce',
  vectorEnforceMode: 'enforce',
  consensusMode: 'inline',
  consensusThreshold: 0.55,
  sandboxEnabled: true,
  sandboxIsolation: 'namespace',
  sandboxRuntimeWrapped: true,
  diagnosticsEnabled: true,
  complianceShadowEnabled: true,
  spotlightFormat: 'xml',
  requestTimeoutSeconds: 30,
  ...overrides,
});

export const createGatewayConfigMockData = (db: DB): void => {
  db.gatewayConfig.create({});
};

const hostOf = (url: string): string => {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
};

const refVerdict = (url: string): CheckExternalRefInfo['verdict'] => {
  const lower = url.toLowerCase();
  if (lower.includes('malicious') || lower.includes('hostile'))
    return 'hostile';
  if (lower.includes('unreachable') || lower.includes('timeout'))
    return 'unfetchable';
  if (lower.includes('suspicious')) return 'mitigated';

  return 'clean';
};

export function runSandboxProbe(
  refs: CheckExternalRef[] | undefined,
  sandboxEnabled: boolean
): CheckExternalRefsInfo | undefined {
  if (!sandboxEnabled || !refs || refs.length === 0) return undefined;

  const resolved: CheckExternalRefInfo[] = refs.map((ref) => {
    const url = ref.url ?? '';
    const verdict = refVerdict(url);

    return {
      source: ref.source,
      host: hostOf(url),
      verdict,
      purified_content:
        verdict === 'unfetchable'
          ? undefined
          : verdict === 'hostile'
            ? '[content withheld -- hostile payload detected]'
            : verdict === 'mitigated'
              ? '[injection markers stripped] Refunds ship within 5 business days.'
              : 'Welcome! Here is how to get started with your account.',
    };
  });

  return {
    scanned: resolved.length,
    blocked: resolved.filter((r) => r.verdict === 'hostile').length,
    mitigated: resolved.filter((r) => r.verdict === 'mitigated').length,
    refs: resolved,
  };
}

export const sandboxBlocked = (info: CheckExternalRefsInfo | undefined) =>
  Boolean(info && (info.blocked ?? 0) > 0);

const SPOTLIGHT_FORMATS: ReadonlySet<string> = new Set(
  Object.values(CheckSpotlightInfoFormat)
);

const toSpotlightFormat = (format: string): CheckSpotlightInfoFormat =>
  SPOTLIGHT_FORMATS.has(format)
    ? (format as CheckSpotlightInfoFormat)
    : 'delim';

const wrapChunk = (
  format: CheckSpotlightInfoFormat,
  source: string,
  trust: string,
  content: string
): string => {
  if (format === 'xml')
    return `<chunk source="${source}" trust="${trust}">${content}</chunk>`;
  if (format === 'json') return JSON.stringify({ source, trust, content });

  return `>>> SOURCE:${source} TRUST:${trust} >>>\n${content}\n<<< END <<<`;
};

export function runSpotlightProbe(
  chunks: CheckSpotlightChunk[] | undefined,
  format: string
): CheckSpotlightInfo | undefined {
  if (!chunks || chunks.length === 0) return undefined;

  const resolvedFormat = toSpotlightFormat(format);

  return {
    format: resolvedFormat,
    source_count: chunks.length,
    chunks: chunks.map((c) => ({
      source: c.source,
      trust: c.trust,
      wrapped: wrapChunk(
        resolvedFormat,
        c.source ?? '',
        c.trust ?? '',
        c.content ?? ''
      ),
    })),
  };
}

export function computeCausalSpans(
  content: string,
  matchedPattern: RegExp | undefined,
  diagnosticsEnabled: boolean,
  blocked: boolean
): CheckCausalSpanInfo[] | undefined {
  if (!diagnosticsEnabled || !blocked) return undefined;
  if (!matchedPattern) return [];

  const match = matchedPattern.exec(content);
  if (!match) return [];

  return [{ start: match.index, end: match.index + match[0].length }];
}
