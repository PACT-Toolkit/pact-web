import { type ControlRef } from '@/src/__codegen__/schema/pact-decisions';
import { type DecisionPayload } from '@/src/lib/decisions/decision_payload';

export const KNOWN_CONTROL_FRAMEWORKS = [
  { value: 'owasp_llm_top10', label: 'OWASP LLM Top 10', badge: 'OWASP' },
  {
    value: 'eu_ai_act_art15',
    label: 'EU AI Act Art. 15',
    badge: 'AI Act Art. 15',
  },
];

export const controlLabel = ({ framework, id }: ControlRef): string => {
  const known = KNOWN_CONTROL_FRAMEWORKS.find((f) => f.value === framework);

  return `${known?.badge ?? framework} ${id}`;
};

const controlSources = (
  payload: DecisionPayload
): (ControlRef[] | undefined)[] => [
  payload.policy?.controls,
  payload.filter?.controls,
  payload.classifier?.controls,
  payload.external_refs?.controls,
  payload.consensus?.controls,
  payload.redactor?.controls,
  payload.rejection?.controls,
];

export const collectDecisionControls = (
  payload: DecisionPayload
): ControlRef[] => {
  const seen = new Set<string>();
  const out: ControlRef[] = [];

  for (const controls of controlSources(payload)) {
    for (const control of controls ?? []) {
      const key = `${control.framework}\u0000${control.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(control);
    }
  }

  return out;
};
