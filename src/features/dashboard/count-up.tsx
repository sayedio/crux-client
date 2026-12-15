'use client';

import * as React from 'react';
import { formatNumber } from '@/lib/format/number';

const PLAYED_KEY = 'dt-census-played';
const DURATION_MS = 700;

let playedThisPageLoad: boolean | undefined;

function alreadyPlayed(): boolean {
  if (playedThisPageLoad === undefined) {
    try {
      playedThisPageLoad = sessionStorage.getItem(PLAYED_KEY) === '1';
      sessionStorage.setItem(PLAYED_KEY, '1');
    } catch {
      playedThisPageLoad = true;
    }
    // Numbers that mount in the same moment all animate; later visits in this tab do not.
    window.setTimeout(() => {
      playedThisPageLoad = true;
    }, 1000);
  }
  return playedThisPageLoad;
}

const easeOut = (t: number): number => 1 - (1 - t) ** 3;

/**
 * The dashboard's one orchestrated moment: the census numbers count up from zero, once per browser
 * session. The server renders the final value, so nothing depends on the animation to be correct,
 * and reduced-motion users never see it.
 */
export function CountUp({ value }: { value: number }) {
  const ref = React.useRef<HTMLSpanElement>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (alreadyPlayed() || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION_MS);
      el.textContent = formatNumber(Math.round(value * easeOut(t)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    el.textContent = formatNumber(0);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      el.textContent = formatNumber(value);
    };
  }, [value]);

  return (
    <span ref={ref} className="tnum">
      {formatNumber(value)}
    </span>
  );
}
