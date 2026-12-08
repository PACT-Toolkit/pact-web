'use client';

import { Fragment, useEffect, useRef, useState } from 'react';

import {
  REVEAL_STAGGER_MS,
  SCRAMBLE_INTERVAL_MS,
  SCRAMBLE_LOWER,
  SCRAMBLE_SYMBOL,
  SCRAMBLE_UPPER,
} from './splash_screen.const';

type ScrambleTextProps = {
  text: string;
  revealStartMs: number;
  prefersReducedMotion: boolean;
};

const buildScrambleSnapshot = (text: string, lockedCount: number): string =>
  text
    .split('')
    .map((c, i) => {
      if (i < lockedCount) return c;
      if (c === ' ' || c === '\n') return c;

      const pool =
        c >= 'A' && c <= 'Z'
          ? SCRAMBLE_UPPER
          : c >= 'a' && c <= 'z'
            ? SCRAMBLE_LOWER
            : SCRAMBLE_SYMBOL;

      return pool[Math.floor(Math.random() * pool.length)];
    })
    .join('');

export const ScrambleText = ({
  text,
  revealStartMs,
  prefersReducedMotion,
}: ScrambleTextProps) => {
  const initialLockedCount = prefersReducedMotion ? text.length : 0;
  const lockedCountRef = useRef(initialLockedCount);
  const [lockedCount, setLockedCount] = useState(initialLockedCount);

  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const id = setInterval(() => {
      if (lockedCountRef.current >= text.length) {
        clearInterval(id);

        return;
      }
      setDisplay(buildScrambleSnapshot(text, lockedCountRef.current));
    }, SCRAMBLE_INTERVAL_MS);

    return () => clearInterval(id);
  }, [text, prefersReducedMotion]);

  useEffect(() => {
    if (prefersReducedMotion) return;
    let revealId: ReturnType<typeof setInterval> | undefined;
    const startId = setTimeout(() => {
      revealId = setInterval(() => {
        if (lockedCountRef.current >= text.length) {
          if (revealId) clearInterval(revealId);

          return;
        }
        lockedCountRef.current += 1;
        setLockedCount(lockedCountRef.current);
        setDisplay(buildScrambleSnapshot(text, lockedCountRef.current));
      }, REVEAL_STAGGER_MS);
    }, revealStartMs);

    return () => {
      clearTimeout(startId);
      if (revealId) clearInterval(revealId);
    };
  }, [revealStartMs, text, prefersReducedMotion]);

  if (lockedCount >= text.length) {
    return <>{text}</>;
  }

  const segments: { value: string; offset: number; isWord: boolean }[] = [];
  let cursor = 0;
  for (const seg of text.split(/(\s+)/)) {
    if (seg.length > 0) {
      segments.push({
        value: seg,
        offset: cursor,
        isWord: !/^\s+$/.test(seg),
      });
    }
    cursor += seg.length;
  }

  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {segments.map(({ value, offset, isWord }, idx) => {
          if (!isWord) {
            return <Fragment key={idx}>{value}</Fragment>;
          }

          const slot = display.slice(offset, offset + value.length);

          return (
            <span
              key={idx}
              className="relative inline-block overflow-hidden align-bottom"
            >
              <span className="invisible">{value}</span>
              <span className="absolute inset-0">{slot}</span>
            </span>
          );
        })}
      </span>
    </>
  );
};
