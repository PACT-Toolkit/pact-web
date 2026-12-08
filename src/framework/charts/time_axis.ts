const DAY_SECONDS = 86400;
const HALF_DAY_SECONDS = DAY_SECONDS / 2;

const MAX_TICKS = 8;

export interface TimeAxisScale {
  domain: [number, number];
  ticks: number[];
}

function localMidnight(unixSeconds: number): number {
  const date = new Date(unixSeconds * 1000);
  date.setHours(0, 0, 0, 0);

  return Math.floor(date.getTime() / 1000);
}

export function computeTimeAxisScale(
  timestampsUnixSeconds: readonly number[]
): TimeAxisScale {
  if (timestampsUnixSeconds.length === 0) {
    const today = localMidnight(Math.floor(Date.now() / 1000));

    return {
      domain: [today - HALF_DAY_SECONDS, today + HALF_DAY_SECONDS],
      ticks: [today],
    };
  }

  const min = Math.min(...timestampsUnixSeconds);
  const max = Math.max(...timestampsUnixSeconds);
  const domain: [number, number] = [
    min - HALF_DAY_SECONDS,
    max + HALF_DAY_SECONDS,
  ];

  const firstDay = localMidnight(domain[0]);
  const lastDay = localMidnight(domain[1]);
  const spanDays = Math.round((lastDay - firstDay) / DAY_SECONDS) + 1;
  const stepDays = Math.max(1, Math.ceil(spanDays / MAX_TICKS));

  const ticks: number[] = [];
  for (let day = firstDay; day <= lastDay; day += stepDays * DAY_SECONDS) {
    ticks.push(day);
  }
  if (ticks[ticks.length - 1] !== lastDay) ticks.push(lastDay);

  return { domain, ticks };
}
