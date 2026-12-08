'use client';

import { motion, type MotionValue, useTransform } from 'motion/react';

import { PactMark } from '../pact_mark';

import {
  ARTWORK_BOTTOM_PCT,
  ARTWORK_TOP_PCT,
  BREATH_BAND_HALF_PCT,
  FILL_TRANSITION_START,
} from './splash_screen.const';

type PactMarkStackProps = {
  progress: MotionValue<number>;
  breathCenter: MotionValue<number>;
  prefersReducedMotion: boolean;
};

export const PactMarkStack = ({
  progress,
  breathCenter,
  prefersReducedMotion,
}: PactMarkStackProps) => {
  const fillT = useTransform(progress, (value) => {
    if (value <= FILL_TRANSITION_START) return 0;

    return (value - FILL_TRANSITION_START) / (100 - FILL_TRANSITION_START);
  });

  const fillCutoff = useTransform(fillT, (t) => {
    const lowerEdge = 100 - ARTWORK_BOTTOM_PCT;
    const upperEdge = 100 - ARTWORK_TOP_PCT;

    return lowerEdge + t * (upperEdge - lowerEdge);
  });

  const breathAlpha = useTransform(fillT, (t) => Math.max(0, 1 - t));

  const breathMask = useTransform(
    [breathCenter, fillCutoff, breathAlpha],
    ([center, cutoff, alpha]: number[]) => {
      const half = BREATH_BAND_HALF_PCT;
      const breath = `linear-gradient(45deg, transparent ${center - half}%, rgba(0, 0, 0, ${alpha}) ${center}%, transparent ${center + half}%)`;
      const fill = `linear-gradient(45deg, black ${cutoff}%, transparent ${cutoff}%)`;

      return `${breath}, ${fill}`;
    }
  );

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 2.2, ease: 'easeOut', delay: 0.3 }}
      className="relative -mt-10 h-56 w-56 sm:h-90 sm:w-90 md:h-96 md:w-96 lg:h-[28rem] lg:w-[28rem]"
    >
      <PactMark className="absolute inset-0 h-full w-full opacity-20" />
      <motion.div
        style={{
          WebkitMaskImage: breathMask,
          maskImage: breathMask,
        }}
        className="absolute inset-0"
      >
        <PactMark className="h-full w-full" />
      </motion.div>
    </motion.div>
  );
};
