const Z_95 = 1.959964;

export interface WilsonInterval {
  low: number;
  high: number;
}

export function wilsonInterval(
  successes: number,
  trials: number
): WilsonInterval {
  if (trials <= 0) return { low: 0, high: 0 };

  const p = successes / trials;
  const z2 = Z_95 * Z_95;
  const denominator = 1 + z2 / trials;
  const center = p + z2 / (2 * trials);
  const margin =
    Z_95 * Math.sqrt((p * (1 - p)) / trials + z2 / (4 * trials * trials));

  return {
    low: Math.max(0, (center - margin) / denominator),
    high: Math.min(1, (center + margin) / denominator),
  };
}

export function wilsonIntervalForCounts(
  successes: number | undefined,
  trials: number | undefined
): WilsonInterval | undefined {
  if (successes === undefined || trials === undefined) return undefined;

  return wilsonInterval(successes, trials);
}
