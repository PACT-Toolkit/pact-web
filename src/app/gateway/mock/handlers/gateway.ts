import { http, HttpResponse, type RequestHandler } from 'msw';

import { db } from '@/mocks/data/dbFactory';
import { type ConfigEnforcementPatchRequest } from '@/src/__codegen__/rest/config';
import { MSW_PACT_BASE } from '@/src/framework/msw';

const ENFORCE_MODE_VALUES = new Set(['shadow', 'enforce']);
const CONSENSUS_MODE_VALUES = new Set(['inline', 'shadow']);
const KNOWN_PATCH_FIELDS = new Set([
  'classifierEnforceMode',
  'vectorEnforceMode',
  'consensusMode',
]);

const validateEnforcementPatch = (
  body: Record<string, unknown>
): string | undefined => {
  for (const field of Object.keys(body)) {
    if (!KNOWN_PATCH_FIELDS.has(field)) {
      return `unknown field "${field}"`;
    }
  }

  const { classifierEnforceMode, vectorEnforceMode, consensusMode } =
    body as ConfigEnforcementPatchRequest;

  if (
    classifierEnforceMode !== undefined &&
    !ENFORCE_MODE_VALUES.has(classifierEnforceMode)
  ) {
    return 'classifierEnforceMode must be "shadow" or "enforce"';
  }
  if (
    vectorEnforceMode !== undefined &&
    !ENFORCE_MODE_VALUES.has(vectorEnforceMode)
  ) {
    return 'vectorEnforceMode must be "shadow" or "enforce"';
  }
  if (
    consensusMode !== undefined &&
    !CONSENSUS_MODE_VALUES.has(consensusMode)
  ) {
    return 'consensusMode must be "inline" or "shadow"';
  }

  return undefined;
};

export const handlers: RequestHandler[] = [
  http.get(`${MSW_PACT_BASE}/gateway/v1/config`, () =>
    HttpResponse.json(db.gatewayConfig.findFirst(() => true)!)
  ),

  http.patch(
    `${MSW_PACT_BASE}/gateway/v1/config/enforcement`,
    async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>;
      const validationError = validateEnforcementPatch(body);
      if (validationError) {
        return HttpResponse.json(validationError, { status: 400 });
      }

      const patch = body as ConfigEnforcementPatchRequest;
      const updated = db.gatewayConfig.update(
        () => true,
        (config) => ({ ...config, ...patch })
      );

      return HttpResponse.json(updated);
    }
  ),
];
