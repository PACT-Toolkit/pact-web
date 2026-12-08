import { useXAxisScale } from 'recharts';

import { type CategoryChartPoint } from '@/src/app/benchmark/domain/benchmark_category_chart';

const LABEL_GAP_PX = 6;

export type BenchmarkCategoryBarSeries = 'detection' | 'fp';

interface BenchmarkCategoryBarLabelProps {
  series: BenchmarkCategoryBarSeries;
  points: readonly CategoryChartPoint[];
  y?: number | string;
  height?: number | string;
  value?: unknown;
}

export const BenchmarkCategoryBarLabel = ({
  series,
  points,
  y,
  height,
  value,
}: BenchmarkCategoryBarLabelProps) => {
  const xScale = useXAxisScale();
  const point = points.find((p) => p.category === value);
  const interval =
    series === 'detection' ? point?.detectionInterval : point?.fpInterval;
  const barTop = Number(y);
  const barHeight = Number(height);

  if (!point || !interval || !xScale || Number.isNaN(barTop + barHeight)) {
    return null;
  }

  const whiskerEnd = xScale(interval.high);
  if (whiskerEnd === undefined) return null;

  const count = series === 'detection' ? point.detectionCount : point.fpCount;
  const note = series === 'detection' ? point.detectionNote : point.fpNote;

  return (
    <text
      x={whiskerEnd + LABEL_GAP_PX}
      y={barTop + barHeight / 2}
      dominantBaseline="central"
      className="text-[10px]"
      data-testid={`benchmark-category-${series}-label`}
    >
      <tspan className="fill-muted-foreground">{count}</tspan>
      {note && <tspan className="fill-warning">{` · ${note}`}</tspan>}
    </text>
  );
};
