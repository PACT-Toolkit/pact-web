'use client';

import { motion } from 'motion/react';

import { CornerBrackets } from './corner_brackets';
import { ScrambleText } from './scramble_text';
import { CONTINUE_SLIDE_MS, CONTINUE_TEXT } from './splash_screen.const';

type ContinueButtonProps = {
  prefersReducedMotion: boolean;
  onClick: () => void;
};

export const ContinueButton = ({
  prefersReducedMotion,
  onClick,
}: ContinueButtonProps) => (
  <motion.button
    key="continue"
    type="button"
    onClick={onClick}
    initial={prefersReducedMotion ? { x: 0 } : { x: 80 }}
    animate={{ x: 0 }}
    transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
    whileHover={prefersReducedMotion ? undefined : { scale: 1.03 }}
    whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
    className="relative cursor-pointer bg-current/0 px-12 py-5 font-grotesk text-2xl font-medium tracking-normal text-current backdrop-blur-xl transition-colors outline-none hover:bg-current/0.5 focus-visible:ring-2 focus-visible:ring-current/40 md:absolute md:top-1/2 md:right-12 md:-translate-y-1/2 md:px-16 md:py-7 md:text-3xl"
  >
    <ScrambleText
      text={CONTINUE_TEXT}
      revealStartMs={CONTINUE_SLIDE_MS}
      prefersReducedMotion={prefersReducedMotion}
    />
    <CornerBrackets prefersReducedMotion={prefersReducedMotion} />
  </motion.button>
);
