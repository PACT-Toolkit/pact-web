export type FlagToggleFailureAction = 'flag' | 'unflag';

export interface TestRuleFormState {
  pattern: string;
  verdict: string;
  kind: 'input' | 'output' | 'external_content';
  content: string;
  ruleId: string;
  description: string;
  action: string;
  tags: string;
}
