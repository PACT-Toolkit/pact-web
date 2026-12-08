'use client';

import { motion } from 'motion/react';

import { SplashFacade } from './splash_facade';
import {
  SPLIT_LINE_DRAW_EASE,
  SPLIT_LINE_DRAW_S,
  SPLIT_SLIDE_DELAY_S,
  SPLIT_SLIDE_EASE,
  SPLIT_SLIDE_S,
} from './splash_screen.const';

export const SplitTransition = () => (
  <>
    <motion.div
      key="split-top"
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden"
      style={{ clipPath: 'inset(0 0 50% 0)' }}
      initial={{ y: 0 }}
      animate={{ y: '-100%' }}
      transition={{
        duration: SPLIT_SLIDE_S,
        ease: SPLIT_SLIDE_EASE,
        delay: SPLIT_SLIDE_DELAY_S,
      }}
    >
      <SplashFacade />
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-1/2 h-px origin-center bg-current"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{
          duration: SPLIT_LINE_DRAW_S,
          ease: SPLIT_LINE_DRAW_EASE,
        }}
      />
    </motion.div>

    <motion.div
      key="split-bottom"
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden"
      style={{ clipPath: 'inset(50% 0 0 0)' }}
      initial={{ y: 0 }}
      animate={{ y: '100%' }}
      transition={{
        duration: SPLIT_SLIDE_S,
        ease: SPLIT_SLIDE_EASE,
        delay: SPLIT_SLIDE_DELAY_S,
      }}
    >
      <SplashFacade />
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 h-px origin-center bg-current"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{
          duration: SPLIT_LINE_DRAW_S,
          ease: SPLIT_LINE_DRAW_EASE,
        }}
      />
    </motion.div>
  </>
);
