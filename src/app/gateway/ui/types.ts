import { type EnforcementField } from '@/src/app/gateway/domain/gateway_enforcement_patch';

export interface PendingEnforcementChange {
  field: EnforcementField;
  previousValue: string | undefined;
  nextValue: string;
}
