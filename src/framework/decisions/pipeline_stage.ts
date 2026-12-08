import {
  Brain,
  Eraser,
  Globe,
  Shield,
  Users,
  type LucideIcon,
} from 'lucide-react';

export type PipelineStageId =
  'filter' | 'classifier' | 'sandbox' | 'consensus' | 'redactor';

export const PIPELINE_STAGE_ORDER: PipelineStageId[] = [
  'filter',
  'classifier',
  'sandbox',
  'consensus',
  'redactor',
];

export const PIPELINE_STAGE_LABEL: Record<PipelineStageId, string> = {
  filter: 'Filter',
  classifier: 'Classifier',
  sandbox: 'Sandbox',
  consensus: 'Consensus',
  redactor: 'Redactor',
};

const STAGE_LABEL_BY_ID = new Map<string, string>(
  Object.entries(PIPELINE_STAGE_LABEL)
);

export const pipelineStageLabel = (id: string): string | undefined =>
  STAGE_LABEL_BY_ID.get(id);

export const PIPELINE_STAGE_ICON: Record<string, LucideIcon> = {
  filter: Shield,
  classifier: Brain,
  sandbox: Globe,
  consensus: Users,
  redactor: Eraser,
};
