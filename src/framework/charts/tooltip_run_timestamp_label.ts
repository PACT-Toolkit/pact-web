import { type ReactNode } from 'react';
import { type TooltipPayloadEntry } from 'recharts';

export function chartRunTimestampLabelFormatter<
  TPoint extends { ran_at: number },
>(
  formatTimestamp: (unixSeconds: number) => string
): (
  value: ReactNode,
  payload: ReadonlyArray<TooltipPayloadEntry>
) => ReactNode {
  return (_value, payload) => {
    const point = payload[0]?.payload as TPoint | undefined;

    return point ? formatTimestamp(point.ran_at) : '';
  };
}
