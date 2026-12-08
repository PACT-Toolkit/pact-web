'use client';

import {
  AnimatePresence,
  animate,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import { useEffect, useState } from 'react';

import {
  isLocalDevelopment,
  isMock,
} from '@/src/framework/helpers/environment';
import { ThemeToggle } from '@/src/framework/theme';

import { ContinueButton } from './continue_button';
import { CountDisplay } from './count_display';
import { EtherealBackdrop } from './ethereal_backdrop';
import { PactMarkStack } from './pact_mark_stack';
import {
  BREATH_CYCLE_S,
  ENTRY_DURATION_MS,
  NUMBER_EXIT_MS,
  POST_NUMBER_BUFFER_MS,
  SAFETY_TIMEOUT_MS,
  SPLIT_TEXT_TOTAL_MS,
  SPLIT_TOTAL_MS,
  SWEEP_EASE,
  VISIBLE_DURATION_MS,
} from './splash_screen.const';
import { markShown } from './splash_throttle';
import { SplitTransition } from './split_transition';
import { WelcomeCopy } from './welcome_copy';

type SplashScreenProps = {
  onClose: () => void;
};

export const SplashScreen = ({ onClose }: SplashScreenProps) => {
  const prefersReducedMotion = useReducedMotion() ?? false;

  const progress = useMotionValue(0);
  const rounded = useTransform(progress, (value) => Math.round(value));
  const breathCenter = useMotionValue(0);

  const [count, setCount] = useState(0);
  const [ready, setReady] = useState(false);
  const [splitTextDone, setSplitTextDone] = useState(false);
  const [numberGone, setNumberGone] = useState(false);
  const [closing, setClosing] = useState(false);

  useMotionValueEvent(rounded, 'change', setCount);

  useEffect(() => {
    const delay = prefersReducedMotion ? 0 : SPLIT_TEXT_TOTAL_MS;
    const id = setTimeout(() => setSplitTextDone(true), delay);

    return () => clearTimeout(id);
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (!ready) return;

    const exitMs = prefersReducedMotion
      ? 200
      : NUMBER_EXIT_MS + POST_NUMBER_BUFFER_MS;
    const id = setTimeout(() => setNumberGone(true), exitMs);

    return () => clearTimeout(id);
  }, [ready, prefersReducedMotion]);

  useEffect(() => {
    let cancelled = false;

    if (prefersReducedMotion) {
      animate(progress, 100, { duration: 0 }).then(() => {
        if (!cancelled) setReady(true);
      });

      return () => {
        cancelled = true;
      };
    }

    const documentLoaded =
      document.readyState === 'complete'
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            window.addEventListener('load', () => resolve(), { once: true });
          });

    const signals: Array<Promise<unknown>> = [
      document.fonts ? document.fonts.ready : Promise.resolve(),
      documentLoaded,
    ];

    const sweep = animate(progress, 100, {
      duration: VISIBLE_DURATION_MS / 1000,
      ease: SWEEP_EASE,
      delay: ENTRY_DURATION_MS / 1000,
    });

    const breath = animate(breathCenter, 100, {
      duration: BREATH_CYCLE_S,
      ease: 'easeInOut',
      repeat: Infinity,
      repeatType: 'loop',
      delay: ENTRY_DURATION_MS / 1000,
    });

    const safetyFired = new Promise<void>((resolve) => {
      setTimeout(resolve, SAFETY_TIMEOUT_MS);
    });
    const signalsReady = Promise.race([
      Promise.all(signals).then(() => undefined),
      safetyFired,
    ]);

    void Promise.all([sweep, signalsReady]).then(() => {
      if (cancelled) return;
      breath.stop();
      setReady(true);
    });

    return () => {
      cancelled = true;
      sweep.stop();
      breath.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleContinue = () => {
    markShown();

    if (prefersReducedMotion) {
      onClose();

      return;
    }

    setClosing(true);
    setTimeout(onClose, SPLIT_TOTAL_MS);
  };

  const showDevThemeToggle = isMock() || isLocalDevelopment();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to PACT"
      aria-busy={!ready}
      className={`fixed inset-0 z-50 flex min-h-svh flex-col items-center justify-start gap-12 overflow-hidden pt-[5vh] pb-[5vh] text-black dark:text-white md:gap-30 md:pt-[8vh] md:pb-0 ${
        closing ? '' : 'bg-white dark:bg-black'
      }`}
    >
      {!closing && <EtherealBackdrop />}

      {showDevThemeToggle && !closing && (
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>
      )}

      {closing ? (
        <SplitTransition />
      ) : (
        <>
          <PactMarkStack
            progress={progress}
            breathCenter={breathCenter}
            prefersReducedMotion={prefersReducedMotion}
          />

          <div className="relative flex w-full flex-1 flex-col items-center justify-center gap-16 text-6xl leading-none tabular-nums tracking-tight md:min-h-[1em] md:flex-none md:flex-row md:justify-start md:gap-0 md:text-8xl">
            <div className="mx-auto -mt-5 flex overflow-hidden">
              <AnimatePresence>
                {!ready && (
                  <CountDisplay
                    count={count}
                    splitTextDone={splitTextDone}
                    prefersReducedMotion={prefersReducedMotion}
                  />
                )}
              </AnimatePresence>
            </div>

            <AnimatePresence>
              {numberGone && (
                <WelcomeCopy prefersReducedMotion={prefersReducedMotion} />
              )}
            </AnimatePresence>

            <AnimatePresence>
              {numberGone && (
                <ContinueButton
                  prefersReducedMotion={prefersReducedMotion}
                  onClick={handleContinue}
                />
              )}
            </AnimatePresence>
          </div>
        </>
      )}

      <span role="status" aria-live="polite" className="sr-only">
        {ready ? 'PACT is ready' : 'Loading PACT'}
      </span>
    </div>
  );
};
