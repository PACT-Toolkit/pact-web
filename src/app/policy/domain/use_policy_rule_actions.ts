import { useSWRConfig } from 'swr';

import {
  createRule,
  getListRulesKey,
  publishRule,
  revokeRule,
  type listRulesResponse,
} from '@/src/__codegen__/rest/rules';
import {
  type CreateRuleInput,
  type PolicyRule,
  RuleActionError,
  RuleCreateError,
  ruleActionErrorCodeForStatus,
} from '@/src/app/policy/domain/policy_rule';
import { describeHttpFailure } from '@/src/framework/http/extract_error_message';

const replaceRuleInCache = (
  current: listRulesResponse | undefined,
  updated: PolicyRule
): listRulesResponse | undefined => {
  if (!current || current.status !== 200) return current;

  return {
    ...current,
    data: {
      rules: current.data.rules.map((r) => (r.id === updated.id ? updated : r)),
    },
  };
};

const patchRuleStatusInCache = (
  current: listRulesResponse | undefined,
  ruleId: string,
  status: string
): listRulesResponse | undefined => {
  if (!current || current.status !== 200) return current;

  return {
    ...current,
    data: {
      rules: current.data.rules.map((r) =>
        r.id === ruleId ? { ...r, status } : r
      ),
    },
  };
};

export function usePolicyRuleActions() {
  const { mutate: globalMutate } = useSWRConfig();

  const createPolicyRule = async (
    input: CreateRuleInput
  ): Promise<PolicyRule> => {
    const res = await createRule(input);
    if (res.status !== 201) {
      throw new RuleCreateError(
        res.status,
        describeHttpFailure(res.status, res.data)
      );
    }
    await globalMutate(getListRulesKey());

    return res.data;
  };

  const patchListRule = (
    updater: (
      current: listRulesResponse | undefined
    ) => listRulesResponse | undefined
  ): Promise<unknown> =>
    globalMutate<listRulesResponse>(getListRulesKey(), updater, {
      revalidate: false,
      populateCache: true,
    });

  const patchRuleOptimistically = async (
    ruleId: string,
    optimisticStatus: string,
    apiCall: () => Promise<PolicyRule>
  ): Promise<PolicyRule> => {
    let priorStatus: string | undefined;
    await patchListRule((current) => {
      if (current?.status === 200) {
        priorStatus = current.data.rules.find((r) => r.id === ruleId)?.status;
      }

      return patchRuleStatusInCache(current, ruleId, optimisticStatus);
    });

    try {
      const updated = await apiCall();
      await patchListRule((current) => replaceRuleInCache(current, updated));

      return updated;
    } catch (err) {
      if (priorStatus !== undefined) {
        const rollbackStatus = priorStatus;
        await patchListRule((current) =>
          patchRuleStatusInCache(current, ruleId, rollbackStatus)
        );
      }

      throw err;
    }
  };

  const runRuleAction = async (
    ruleId: string,
    optimisticStatus: string,
    apiCall: () => Promise<PolicyRule>
  ): Promise<PolicyRule> => {
    try {
      return await patchRuleOptimistically(ruleId, optimisticStatus, apiCall);
    } catch (err) {
      if (
        err instanceof RuleActionError &&
        (err.code === 'illegal_transition' || err.code === 'not_found')
      ) {
        void globalMutate(getListRulesKey());
      }

      throw err;
    }
  };

  const publishPolicyRule = (ruleId: string): Promise<PolicyRule> =>
    runRuleAction(ruleId, 'published', async () => {
      const res = await publishRule(ruleId);
      if (res.status !== 200) {
        throw new RuleActionError(
          ruleActionErrorCodeForStatus(res.status),
          `publish rule failed (${res.status})`
        );
      }

      return res.data;
    });

  const revokePolicyRule = (ruleId: string): Promise<PolicyRule> =>
    runRuleAction(ruleId, 'revoked', async () => {
      const res = await revokeRule(ruleId);
      if (res.status !== 200) {
        throw new RuleActionError(
          ruleActionErrorCodeForStatus(res.status),
          `revoke rule failed (${res.status})`
        );
      }

      return res.data;
    });

  return {
    createRule: createPolicyRule,
    publishRule: publishPolicyRule,
    revokeRule: revokePolicyRule,
  };
}
