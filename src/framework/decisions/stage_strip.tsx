import { Brain } from 'lucide-react';

import {
  PIPELINE_STAGE_ICON,
  PIPELINE_STAGE_LABEL,
  type PipelineStageId,
} from '@/src/framework/decisions/pipeline_stage';
import { formatDurationMs } from '@/src/framework/format/format_duration_ms';

export const StageStrip = ({
  stages,
  testId,
}: {
  stages: { id: PipelineStageId; blocked: boolean; durationMs?: number }[];
  testId?: string;
}) => {
  if (stages.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5" data-testid={testId}>
      {stages.map(({ id, blocked, durationMs }) => {
        const Icon = PIPELINE_STAGE_ICON[id] ?? Brain;

        return (
          <span
            key={id}
            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium ${
              blocked
                ? 'bg-destructive/10 text-destructive'
                : 'bg-muted text-muted-foreground'
            }`}
          >
            <Icon className="h-3 w-3" aria-hidden />
            {PIPELINE_STAGE_LABEL[id]}
            {durationMs !== undefined && (
              <span
                className="font-normal opacity-70"
                data-testid={`stage-duration-${id}`}
              >
                {formatDurationMs(durationMs)}
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
};
