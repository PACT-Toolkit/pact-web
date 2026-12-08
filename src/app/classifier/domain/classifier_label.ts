import { type ClassifierLabelVerdictRequest } from '@/src/__codegen__/rest/classifier';

export type OperatorLabelAction = 'false_positive' | 'false_negative';

export type CorrectionLabel = 'prompt_injection' | 'jailbreak' | 'sensitive';

export const CORRECTION_LABEL_OPTIONS: readonly CorrectionLabel[] = [
  'prompt_injection',
  'jailbreak',
  'sensitive',
];

export const availableLabelAction = (label?: string): OperatorLabelAction =>
  label === 'benign' ? 'false_negative' : 'false_positive';

const LABEL_SOURCE = 'classifier_test_panel';

export interface BuildLabelVerdictRequestParams {
  requestId: string;
  content: string;
  predictedLabel: string;
  predictedConfidence?: number;
  operatorLabel: OperatorLabelAction;
  correctionLabel?: CorrectionLabel;
}

export const buildLabelVerdictRequest = (
  params: BuildLabelVerdictRequestParams
): ClassifierLabelVerdictRequest => ({
  requestId: params.requestId,
  content: params.content,
  predictedLabel: params.predictedLabel,
  predictedConfidence: params.predictedConfidence,
  operatorLabel: params.operatorLabel,
  correctionLabel: params.correctionLabel,
  source: LABEL_SOURCE,
});
