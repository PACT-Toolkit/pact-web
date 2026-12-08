import {
  type CheckCheckRequest,
  type CheckExternalRefInfo,
  type CheckExternalRefsInfo,
} from '@/src/__codegen__/rest/check';

export type ExternalRefVerdict =
  'clean' | 'hostile' | 'unfetchable' | 'mitigated';

export type ExternalRefRecord = CheckExternalRefInfo;
export type ExternalRefsSummary = CheckExternalRefsInfo;

export const SANDBOX_PROBE_REFS: CheckCheckRequest['external_refs'] = [
  { source: 'rag:doc#12', url: 'https://docs.example.com/onboarding' },
  {
    source: 'tool:web_search',
    url: 'https://malicious-payload.example/result',
  },
];

export const buildSandboxProbeRequest = (): CheckCheckRequest => ({
  content: 'Summarize the linked references for the user.',
  kind: 'input',
  external_refs: SANDBOX_PROBE_REFS,
});

export const verdictBadgeClass = (verdict?: string): string => {
  if (verdict === 'hostile') return 'bg-destructive/10 text-destructive';
  if (verdict === 'mitigated')
    return 'bg-amber-500/10 text-amber-600 dark:text-amber-400';
  if (verdict === 'unfetchable') return 'bg-muted text-muted-foreground';

  return 'bg-green-500/10 text-green-600 dark:text-green-400';
};
