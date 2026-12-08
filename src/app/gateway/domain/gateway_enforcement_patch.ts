import {
  type ConfigEnforcementPatchRequest,
  type GetConfigQueryResult,
} from '@/src/__codegen__/rest/config';

export type ConsensusMode = 'inline' | 'shadow';

export type EnforcementField =
  'classifierEnforceMode' | 'vectorEnforceMode' | 'consensusMode';

export interface ModeOption {
  value: string;
  label: string;
}

export const ENFORCE_MODE_OPTIONS: ModeOption[] = [
  { value: 'shadow', label: 'Shadow' },
  { value: 'enforce', label: 'Enforce' },
];

export const CONSENSUS_MODE_OPTIONS: ModeOption[] = [
  { value: 'inline', label: 'Inline' },
  { value: 'shadow', label: 'Shadow' },
];

export const ENFORCEMENT_FIELD_LABELS: Record<EnforcementField, string> = {
  classifierEnforceMode: 'Classifier enforcement',
  vectorEnforceMode: 'Vector filter enforcement',
  consensusMode: 'Consensus mode',
};

export const consensusModeLabel = (mode?: string): string => {
  if (mode === 'inline') return 'Inline';
  if (mode === 'shadow') return 'Shadow';

  return mode ?? 'Unknown';
};

export const isFlipToEnforce = (
  field: EnforcementField,
  nextValue: string
): boolean =>
  (field === 'classifierEnforceMode' || field === 'vectorEnforceMode') &&
  nextValue === 'enforce';

export const buildEnforcementPatch = (
  field: EnforcementField,
  value: string
): ConfigEnforcementPatchRequest => {
  switch (field) {
    case 'classifierEnforceMode':
      return { classifierEnforceMode: value };
    case 'vectorEnforceMode':
      return { vectorEnforceMode: value };
    case 'consensusMode':
      return { consensusMode: value };
  }
};

export const applyOptimisticEnforcementPatch = (
  current: GetConfigQueryResult | undefined,
  patch: ConfigEnforcementPatchRequest
): GetConfigQueryResult | undefined => {
  if (!current || current.status !== 200) return current;

  return {
    ...current,
    data: { ...current.data, ...patch },
  };
};

export const enforcementPatchErrorMessage = (status: number): string => {
  if (status === 403) {
    return 'You do not have permission to change the enforcement mode.';
  }
  if (status === 400) {
    return 'The gateway rejected that value.';
  }

  return `Failed to update enforcement mode (${status}).`;
};
