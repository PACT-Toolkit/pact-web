import useSWR from 'swr';

import { type AttackChip } from '@/src/app/test_lab/ui/types';
import { httpClient } from '@/src/framework/http';

const CORPUS_EXAMPLES_URL = '/api/pact/benchmark/v1/corpus/examples';

const fetchCorpusExamples = (url: string): Promise<AttackChip[]> =>
  httpClient.get<AttackChip[]>(url).then((r) => r.data);

export function useTestLabCorpusExamples() {
  const { data, error, isLoading } = useSWR<AttackChip[]>(
    CORPUS_EXAMPLES_URL,
    fetchCorpusExamples,
    { revalidateOnFocus: false, revalidateOnReconnect: false }
  );

  return {
    examples: data ?? [],
    error,
    isLoading,
  };
}
