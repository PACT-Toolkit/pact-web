export interface BenchmarkJobErrorDescription {
  title: string;
  detail?: string;
  code: string | null;
}

interface BenchmarkJobErrorCopy {
  title: string;
  detail: string;
}

const JOB_ERROR_COPY: Record<string, BenchmarkJobErrorCopy> = {
  auth_token_expired: {
    title: 'Your session expired before the run finished.',
    detail:
      'Sign in again and re-run the job. Rows already checked are not kept.',
  },
};

const EVIDENCE_FORBIDDEN_CODE = 'evidence_forbidden';

const EVIDENCE_FORBIDDEN_COPY: BenchmarkJobErrorCopy = {
  title: 'This account cannot run ablation jobs.',
  detail:
    "Ablation needs the gateway's evidence mode. Add the submitting user's id to the gateway's PACT_CHECK_EVIDENCE_USER_IDS, then run the job again.",
};

export const describeJobError = (
  code: string | null | undefined
): BenchmarkJobErrorDescription => {
  if (!code) {
    return { title: '', code: null };
  }

  const known = JOB_ERROR_COPY[code];
  if (known) {
    return { title: known.title, detail: known.detail, code };
  }

  if (code.includes(EVIDENCE_FORBIDDEN_CODE)) {
    return {
      title: EVIDENCE_FORBIDDEN_COPY.title,
      detail: EVIDENCE_FORBIDDEN_COPY.detail,
      code: EVIDENCE_FORBIDDEN_CODE,
    };
  }

  return { title: code, code: null };
};
