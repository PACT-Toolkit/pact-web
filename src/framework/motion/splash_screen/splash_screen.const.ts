export const ENTRY_DURATION_MS = 2200;

export const VISIBLE_DURATION_MS = 7800;

export const SWEEP_EASE: [number, number, number, number] = [
  0.25, 0.46, 0.45, 0.94,
];

export const SAFETY_TIMEOUT_MS = ENTRY_DURATION_MS + VISIBLE_DURATION_MS;

export const BREATH_CYCLE_S = 2.2;

export const BREATH_BAND_HALF_PCT = 30;

export const ARTWORK_TOP_PCT = 16;
export const ARTWORK_BOTTOM_PCT = 84;

export const FILL_TRANSITION_START = 70;

export const NUMBER_EXIT_MS = 550;
export const POST_NUMBER_BUFFER_MS = 80;

export const SPLIT_TEXT_CHARS = ['0', '%'] as const;
export const SPLIT_TEXT_DELAY_S = 0.5;
export const SPLIT_TEXT_CHAR_DURATION_S = 0.8;
export const SPLIT_TEXT_STAGGER_S = 0.12;
export const SPLIT_TEXT_TOTAL_MS =
  (SPLIT_TEXT_DELAY_S +
    (SPLIT_TEXT_CHARS.length - 1) * SPLIT_TEXT_STAGGER_S +
    SPLIT_TEXT_CHAR_DURATION_S) *
  1000;

export const CORNER_DELAY_S = 0.5;
export const CORNER_DURATION_S = 10;
export const CORNER_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const CORNER_ANCHORS = [
  { position: '-top-5 -left-5 md:-top-7 md:-left-7', origin: '0% 0%' },
  { position: '-top-5 -right-5 md:-top-7 md:-right-7', origin: '100% 0%' },
  { position: '-bottom-5 -left-5 md:-bottom-7 md:-left-7', origin: '0% 100%' },
  {
    position: '-bottom-5 -right-5 md:-bottom-7 md:-right-7',
    origin: '100% 100%',
  },
] as const;

export const SCRAMBLE_UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const SCRAMBLE_LOWER = 'abcdefghijklmnopqrstuvwxyz';
export const SCRAMBLE_SYMBOL = '0123456789!@#$%&*';
export const SCRAMBLE_INTERVAL_MS = 50;
export const REVEAL_STAGGER_MS = 50;

export const HEADING_SLIDE_MS = 1100;
export const SUBTITLE_SLIDE_MS = 1200;
export const CONTINUE_SLIDE_MS = 800;

export const HEADING_TEXT = 'Welcome to PACT';
export const SUBTITLE_LINE_1 = 'Press continue to login';
export const SUBTITLE_LINE_2 = 'to your pact dashboard';
export const CONTINUE_TEXT = 'Continue';

export const HEADING_REVEAL_START_MS = HEADING_SLIDE_MS;
export const HEADING_REVEAL_END_MS =
  HEADING_REVEAL_START_MS + HEADING_TEXT.length * REVEAL_STAGGER_MS;
export const SUBTITLE_LINE_1_REVEAL_START_MS = Math.max(
  HEADING_REVEAL_END_MS,
  SUBTITLE_SLIDE_MS
);
export const SUBTITLE_LINE_2_REVEAL_START_MS =
  SUBTITLE_LINE_1_REVEAL_START_MS + SUBTITLE_LINE_1.length * REVEAL_STAGGER_MS;

export const SPLIT_LINE_DRAW_S = 0.4;
export const SPLIT_LINE_DRAW_EASE: [number, number, number, number] = [
  0.16, 1, 0.3, 1,
];

export const SPLIT_SLIDE_DELAY_S = SPLIT_LINE_DRAW_S + 0.2;

export const SPLIT_SLIDE_S = 1.4;
export const SPLIT_SLIDE_EASE: [number, number, number, number] = [
  0.83, 0, 0.17, 1,
];

export const SPLIT_TOTAL_MS = (SPLIT_SLIDE_DELAY_S + SPLIT_SLIDE_S) * 1000;

export const SPLASH_SESSION_KEY = 'pact:splash:shown';
