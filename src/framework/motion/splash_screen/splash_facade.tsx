'use client';

import { useMotionValue } from 'motion/react';

import { ContinueButton } from './continue_button';
import { EtherealBackdrop } from './ethereal_backdrop';
import { PactMarkStack } from './pact_mark_stack';
import { WelcomeCopy } from './welcome_copy';

export const SplashFacade = () => {
  const frozenProgress = useMotionValue(100);
  const frozenBreath = useMotionValue(0);

  return (
    <div className="pointer-events-none relative isolate flex min-h-svh w-full flex-col items-center justify-start gap-12 bg-white pt-[5vh] pb-[5vh] text-black md:gap-30 md:pt-[8vh] md:pb-0 dark:bg-black dark:text-white">
      <EtherealBackdrop />
      <PactMarkStack
        progress={frozenProgress}
        breathCenter={frozenBreath}
        prefersReducedMotion
      />
      <div className="relative flex w-full flex-1 flex-col items-center justify-center gap-16 text-6xl leading-none tabular-nums tracking-tight md:min-h-[1em] md:flex-none md:flex-row md:justify-start md:gap-0 md:text-8xl">
        <WelcomeCopy prefersReducedMotion />
        <ContinueButton prefersReducedMotion onClick={() => undefined} />
      </div>
    </div>
  );
};
