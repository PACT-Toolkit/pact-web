import { type ConsensusVote } from '@/src/app/consensus/domain/consensus_record';
import { formatPercent } from '@/src/framework/format/format_percent';

export const ConsensusVoteChip = ({ vote }: { vote: ConsensusVote }) => (
  <span className="flex items-center gap-1 rounded border bg-muted/40 px-1.5 py-0.5 font-mono text-xs">
    <span className="text-muted-foreground">
      {vote.backend_id || 'backend'}
    </span>
    {vote.label && <span className="font-semibold">{vote.label}</span>}
    {typeof vote.score === 'number' && (
      <span className="text-muted-foreground">{formatPercent(vote.score)}</span>
    )}
  </span>
);
