'use client';

import { useCallback, useRef, useState } from 'react';

import { checkBreach } from './check_breach';

const MIN_LEN_FOR_BREACH_CHECK = 15;

export const usePasswordBreachWarning = () => {
  const [warning, setWarning] = useState(false);
  const abort = useRef<AbortController | null>(null);

  const onPasswordBlur = useCallback(
    (e: React.FocusEvent<HTMLInputElement>) => {
      const pw = e.target.value;
      setWarning(false);
      abort.current?.abort();
      if (pw.length < MIN_LEN_FOR_BREACH_CHECK) return;

      const ctrl = new AbortController();
      abort.current = ctrl;
      checkBreach(pw, ctrl.signal).then((hit) => {
        if (!ctrl.signal.aborted) setWarning(hit);
      });
    },
    []
  );

  return { warning, onPasswordBlur };
};
