import { cn } from '@/src/lib/utils';

interface StatTileProps {
  label: string;
  value: string | number;
  valueClass?: string;
  secondaryText?: string;
  size?: 'sm' | 'lg';
  title?: string;
  className?: string;
  testId?: string;
}

export const StatTile = ({
  label,
  value,
  valueClass,
  secondaryText,
  size = 'lg',
  title,
  className,
  testId,
}: StatTileProps) => (
  <div
    data-testid={testId}
    title={title}
    className={cn('flex flex-col gap-1 rounded-lg border p-4', className)}
  >
    <span className="text-xs text-muted-foreground">{label}</span>
    <span
      data-slot="stat-tile-value"
      className={cn(
        'font-semibold tabular-nums',
        size === 'lg' ? 'text-2xl' : 'text-sm',
        valueClass
      )}
    >
      {value}
    </span>
    {secondaryText && (
      <span className="text-xs text-muted-foreground">{secondaryText}</span>
    )}
  </div>
);
