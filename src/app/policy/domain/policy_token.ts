import {
  type PolicyIssueTokenRequest,
  type PolicyIssueTokenResponse,
} from '@/src/__codegen__/rest/policy';
import { formatTimestamp } from '@/src/lib/format_timestamp';

export type IssueTokenInput = PolicyIssueTokenRequest;
export type IssuedToken = PolicyIssueTokenResponse;

export const MIN_TTL_SECONDS = 1;
export const MAX_TTL_SECONDS = 86_400;
export const DEFAULT_TTL_SECONDS = 3_600;

export interface BuildIssueTokenRequestParams {
  agentId: string;
  toolId: string;
  scopes: string[];
  ttlSeconds: number;
}

export const buildIssueTokenRequest = (
  params: BuildIssueTokenRequestParams
): IssueTokenInput => ({
  agentId: params.agentId.trim(),
  toolId: params.toolId.trim(),
  scopes: params.scopes.length > 0 ? params.scopes : undefined,
  ttlSeconds: params.ttlSeconds,
});

export const isIssueTokenInputValid = (
  params: BuildIssueTokenRequestParams
): boolean =>
  params.agentId.trim() !== '' &&
  params.toolId.trim() !== '' &&
  params.scopes.length > 0 &&
  Number.isInteger(params.ttlSeconds) &&
  params.ttlSeconds >= MIN_TTL_SECONDS &&
  params.ttlSeconds <= MAX_TTL_SECONDS;

export const formatExpiry = (expiresAtUnix: number): string => {
  const d = new Date(expiresAtUnix * 1000);
  if (Number.isNaN(d.getTime())) return String(expiresAtUnix);

  return formatTimestamp(d, 'compact');
};
