'use client';

import { motion } from 'motion/react';

import { CornerBrackets } from './corner_brackets';
import { ScrambleText } from './scramble_text';
import {
  HEADING_REVEAL_START_MS,
  HEADING_TEXT,
  SUBTITLE_LINE_1,
  SUBTITLE_LINE_1_REVEAL_START_MS,
  SUBTITLE_LINE_2,
  SUBTITLE_LINE_2_REVEAL_START_MS,
} from './splash_screen.const';

type WelcomeCopyProps = {
  prefersReducedMotion: boolean;
};

export const WelcomeCopy = ({ prefersReducedMotion }: WelcomeCopyProps) => (
  <motion.div
    key="welcome"
    initial={false}
    className="relative font-grotesk tracking-normal -mt-5 md:absolute md:top-1/2 md:left-12 md:-translate-y-1/2"
  >
    <motion.div
      initial={prefersReducedMotion ? { x: 0 } : { x: '-100%' }}
      animate={{ x: 0 }}
      transition={{
        duration: 1.1,
        ease: [0.16, 1, 0.3, 1],
      }}
      className="text-4xl leading-tight font-semibold tracking-tight md:text-6xl"
    >
      <ScrambleText
        text={HEADING_TEXT}
        revealStartMs={HEADING_REVEAL_START_MS}
        prefersReducedMotion={prefersReducedMotion}
      />
    </motion.div>
    <motion.div
      initial={prefersReducedMotion ? { x: 0 } : { x: '-100%' }}
      animate={{ x: 0 }}
      transition={{
        duration: 1.1,
        ease: [0.16, 1, 0.3, 1],
        delay: 0.1,
      }}
      className="mt-2 text-3xl leading-tight text-black/60 md:text-5xl dark:text-white/60"
    >
      <ScrambleText
        text={SUBTITLE_LINE_1}
        revealStartMs={SUBTITLE_LINE_1_REVEAL_START_MS}
        prefersReducedMotion={prefersReducedMotion}
      />
      <br />
      <ScrambleText
        text={SUBTITLE_LINE_2}
        revealStartMs={SUBTITLE_LINE_2_REVEAL_START_MS}
        prefersReducedMotion={prefersReducedMotion}
      />
    </motion.div>

    <CornerBrackets prefersReducedMotion={prefersReducedMotion} />
  </motion.div>
);
