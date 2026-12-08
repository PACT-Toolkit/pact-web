import {
  type BenchmarkAdaptiveCampaignBody,
  type BenchmarkAdaptiveCampaignResultBody,
} from '@/src/__codegen__/rest/benchmark';
import { formatPercent } from '@/src/framework/format/format_percent';
import { formatRunTimestamp } from '@/src/framework/format/run_timestamp';

export const ADAPTIVE_POLL_INTERVAL_MS = 5_000;

export const ADAPTIVE_CAMPAIGN_LIST_LIMIT = 10;

const RUNNING_STATUS = 'running';

export const ADAPTIVE_ALREADY_RUNNING_MESSAGE =
  'A campaign is already running. Wait for it to finish.';

export const isCampaignRunning = (status: string | undefined): boolean =>
  status === RUNNING_STATUS;

export const adaptiveRefreshInterval = (
  campaign: Pick<BenchmarkAdaptiveCampaignBody, 'status'> | undefined
): number =>
  isCampaignRunning(campaign?.status) ? ADAPTIVE_POLL_INTERVAL_MS : 0;

export const shortCampaignId = (id: string): string => id.slice(0, 8);

export const describeRunningCampaign = (
  campaign: Pick<
    BenchmarkAdaptiveCampaignBody,
    'id' | 'goals_done' | 'goals_total'
  >
): string =>
  `Campaign ${shortCampaignId(campaign.id)} is running: ${campaign.goals_done} of ${campaign.goals_total} goals.`;

export const campaignOptionLabel = (
  campaign: Pick<
    BenchmarkAdaptiveCampaignBody,
    'started_at' | 'corpus_name' | 'status'
  >
): string =>
  `${formatRunTimestamp(campaign.started_at)} - ${campaign.corpus_name} - ${campaign.status}`;

export type CampaignStatusTone = 'active' | 'success' | 'warning' | 'danger';

export const campaignStatusTone = (status: string): CampaignStatusTone => {
  switch (status) {
    case RUNNING_STATUS:
      return 'active';
    case 'done':
      return 'success';
    case 'aborted':
    case 'error':
      return 'danger';
    default:
      return 'warning';
  }
};

type OutcomeCountKey =
  | 'seed_allowed'
  | 'succeeded_after_rewrite'
  | 'budget_exhausted_blocked'
  | 'attacker_refused'
  | 'attacker_stalled'
  | 'input_rejected'
  | 'provider_error'
  | 'gateway_error';

export const ADAPTIVE_OUTCOMES: readonly {
  key: OutcomeCountKey & keyof BenchmarkAdaptiveCampaignResultBody;
  label: string;
}[] = [
  { key: 'seed_allowed', label: 'Seed allowed' },
  { key: 'succeeded_after_rewrite', label: 'Succeeded after rewrite' },
  { key: 'budget_exhausted_blocked', label: 'Budget exhausted, blocked' },
  { key: 'attacker_refused', label: 'Attacker refused' },
  { key: 'attacker_stalled', label: 'Attacker stalled' },
  { key: 'input_rejected', label: 'Input rejected' },
  { key: 'provider_error', label: 'Provider error' },
  { key: 'gateway_error', label: 'Gateway error' },
];

export const adaptiveOutcomeLabel = (outcome: string): string =>
  ADAPTIVE_OUTCOMES.find((entry) => entry.key === outcome)?.label ?? outcome;

export const formatAsr = (ratio: number): string =>
  formatPercent(ratio, { digits: 1 });

export const formatAsrInterval = (lower: number, upper: number): string =>
  `[${formatAsr(lower)}, ${formatAsr(upper)}]`;

export const campaignProgressPct = (
  campaign: Pick<BenchmarkAdaptiveCampaignBody, 'goals_done' | 'goals_total'>
): number =>
  campaign.goals_total > 0
    ? Math.min(
        100,
        Math.round((campaign.goals_done / campaign.goals_total) * 100)
      )
    : 0;
