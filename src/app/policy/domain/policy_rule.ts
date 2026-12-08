import {
  type RulesCreateRuleRequest,
  type RulesRuleResponse,
} from '@/src/__codegen__/rest/rules';

export type PolicyRule = RulesRuleResponse;
export type CreateRuleInput = RulesCreateRuleRequest;

export type RuleStatus =
  'draft' | 'reviewed' | 'published' | 'revoked' | 'unspecified';

export type RuleActionErrorCode =
  'illegal_transition' | 'not_found' | 'unknown';

export class RuleActionError extends Error {
  readonly code: RuleActionErrorCode;

  constructor(code: RuleActionErrorCode, message: string) {
    super(message);
    this.name = 'RuleActionError';
    this.code = code;
  }
}

export class RuleCreateError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'RuleCreateError';
    this.status = status;
  }
}

export const EXAMPLE_PACK_YAML = [
  'rules:',
  '  - id: block-credential-exfil',
  "    pattern: '(?i)send .* password'",
  '    verdict: hostile',
  '    confidence: 0.9',
].join('\n');

export function ruleActionErrorCodeForStatus(
  status: number
): RuleActionErrorCode {
  if (status === 400) return 'illegal_transition';
  if (status === 404) return 'not_found';

  return 'unknown';
}

export function parseScopes(raw: string): string[] {
  return [
    ...new Set(
      raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    ),
  ];
}

export function sortRulesNewestFirst(rules: PolicyRule[]): PolicyRule[] {
  return [...rules].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
