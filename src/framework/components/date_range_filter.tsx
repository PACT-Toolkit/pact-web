import { Input } from '@/src/components/ui/input';
import { cn } from '@/src/lib/utils';

interface DateRangeFilterProps {
  since: string;
  until: string;
  onSinceChange: (value: string) => void;
  onUntilChange: (value: string) => void;
  sinceTestId?: string;
  untilTestId?: string;
  className?: string;
}

export const DateRangeFilter = ({
  since,
  until,
  onSinceChange,
  onUntilChange,
  sinceTestId,
  untilTestId,
  className,
}: DateRangeFilterProps) => (
  <div
    className={cn(
      'flex w-full flex-col gap-2 sm:w-auto sm:flex-row',
      className
    )}
  >
    <label className="flex flex-col gap-1 text-xs text-muted-foreground sm:w-52">
      Since
      <Input
        type="datetime-local"
        value={since}
        onChange={(event) => onSinceChange(event.target.value)}
        aria-label="Since"
        data-testid={sinceTestId}
      />
    </label>
    <label className="flex flex-col gap-1 text-xs text-muted-foreground sm:w-52">
      Until
      <Input
        type="datetime-local"
        value={until}
        onChange={(event) => onUntilChange(event.target.value)}
        aria-label="Until"
        data-testid={untilTestId}
      />
    </label>
  </div>
);
