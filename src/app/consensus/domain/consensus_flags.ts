import {
  type ConsensusSubObject,
  type ConsensusVote,
} from '@/src/app/consensus/domain/consensus_record';

export const LOW_CONFIDENCE_THRESHOLD = 0.6;

export const isSplit = (votes: ConsensusVote[] | undefined): boolean => {
  if (!votes || votes.length < 2) return false;

  const labels = new Set(
    votes
      .map((vote) => vote.label)
      .filter((label): label is string => Boolean(label))
  );

  return labels.size >= 2;
};

export const isNoQuorum = (
  consensus: ConsensusSubObject | undefined
): boolean => consensus?.quorum_reached === false;

export const isFailOpen = (
  consensus: ConsensusSubObject | undefined
): boolean => consensus?.skipped === true;

export const isLowConfidence = (
  consensus: ConsensusSubObject | undefined
): boolean =>
  typeof consensus?.confidence === 'number' &&
  consensus.confidence < LOW_CONFIDENCE_THRESHOLD;

export const isFlaggedRecord = (
  consensus: ConsensusSubObject | undefined
): boolean =>
  isSplit(consensus?.votes) ||
  isNoQuorum(consensus) ||
  isFailOpen(consensus) ||
  isLowConfidence(consensus);
