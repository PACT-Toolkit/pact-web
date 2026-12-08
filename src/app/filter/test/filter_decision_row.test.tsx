import { render, screen } from '@testing-library/react';
import { type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { type AuditAuditEventResponse } from '@/src/__codegen__/rest/audit';
import { FilterDecisionRow } from '@/src/app/filter/ui/FilterDecisionRow';

const blockedEvent: AuditAuditEventResponse = {
  id: 'evt-1',
  requestId: 'req-1',
  createdAt: '2026-01-01T00:00:00.000Z',
  payloadJson: JSON.stringify({
    request_id: 'req-1',
    decision: 'block',
  }),
};

describe('FilterDecisionRow flag-failure banner', () => {
  it('renders "Flag failed." for a failed flag attempt even when isFlagged is true', () => {
    render(
      (
        <FilterDecisionRow
          event={blockedEvent}
          isFlagged
          isFlagging={false}
          flagFailure="flag"
          onToggleFlagFP={vi.fn()}
        />
      ) as ReactNode
    );

    expect(screen.getByText('Flag failed. Try again.')).toBeInTheDocument();
    expect(
      screen.queryByText('Unflag failed. Try again.')
    ).not.toBeInTheDocument();
  });

  it('renders "Unflag failed." for a failed unflag attempt', () => {
    render(
      (
        <FilterDecisionRow
          event={blockedEvent}
          isFlagged
          isFlagging={false}
          flagFailure="unflag"
          onToggleFlagFP={vi.fn()}
        />
      ) as ReactNode
    );

    expect(screen.getByText('Unflag failed. Try again.')).toBeInTheDocument();
    expect(
      screen.queryByText('Flag failed. Try again.')
    ).not.toBeInTheDocument();
  });

  it('renders no banner when flagFailure is undefined', () => {
    render(
      (
        <FilterDecisionRow
          event={blockedEvent}
          isFlagged={false}
          isFlagging={false}
          onToggleFlagFP={vi.fn()}
        />
      ) as ReactNode
    );

    expect(
      screen.queryByText('Flag failed. Try again.')
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText('Unflag failed. Try again.')
    ).not.toBeInTheDocument();
  });
});
