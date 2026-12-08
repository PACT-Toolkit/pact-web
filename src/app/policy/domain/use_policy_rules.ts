import { useMemo } from 'react';
import useSWR from 'swr';

import { getListRulesKey, listRules } from '@/src/__codegen__/rest/rules';
import {
  type PolicyRule,
  sortRulesNewestFirst,
} from '@/src/app/policy/domain/policy_rule';

export function usePolicyRules() {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    getListRulesKey(),
    () => listRules(),
    { revalidateOnFocus: false }
  );

  const rules = useMemo<PolicyRule[]>(
    () => (data?.status === 200 ? sortRulesNewestFirst(data.data.rules) : []),
    [data]
  );

  const httpError =
    data && data.status !== 200
      ? new Error(`rules request failed (${data.status})`)
      : undefined;

  return {
    rules,
    isLoading,
    isValidating,
    error: error ?? httpError,
    refresh: mutate,
  };
}
