import { describe, expect, it } from 'vitest';

import { db } from '@/mocks/data/dbFactory';
import {
  ACCOUNT_EVENT_LABELS,
  decodeAccountPayload,
} from '@/src/app/audit/domain/audit_account_payload';
import {
  AUTH_EVENT_LABELS,
  decodeAuthPayload,
} from '@/src/app/audit/domain/audit_auth_payload';
import {
  FILES_EVENT_LABELS,
  decodeFilesPayload,
} from '@/src/app/audit/domain/audit_files_payload';

const CANONICAL_AUTH_EVENTS = [
  'login_started',
  'login_succeeded',
  'login_failed',
  'login_unverified',
  'register_succeeded',
  'email_verification_requested',
  'email_verified',
  'password_set_link_requested',
  'password_reset_requested',
  'password_changed',
  'session_revoked',
  'user_sessions_revoked',
];

const CANONICAL_ACCOUNT_EVENTS = [
  'user_erasure_requested',
  'consent_recorded',
  'profile_updated',
  'preferences_updated',
];

const CANONICAL_FILES_EVENTS = [
  'file_ready',
  'file_rejected',
  'file_deleted',
  'file_scanned',
];

describe('audit event-label drift guard', () => {
  it('AUTH_EVENT_LABELS covers exactly the canonical pact-auth event set', () => {
    expect(Object.keys(AUTH_EVENT_LABELS).sort()).toEqual(
      [...CANONICAL_AUTH_EVENTS].sort()
    );
  });

  it('ACCOUNT_EVENT_LABELS covers exactly the canonical pact-account event set', () => {
    expect(Object.keys(ACCOUNT_EVENT_LABELS).sort()).toEqual(
      [...CANONICAL_ACCOUNT_EVENTS].sort()
    );
  });

  it('FILES_EVENT_LABELS covers exactly the canonical pact-files event set', () => {
    expect(Object.keys(FILES_EVENT_LABELS).sort()).toEqual(
      [...CANONICAL_FILES_EVENTS].sort()
    );
  });

  it('every seeded pact.auth event has a matching AUTH_EVENT_LABELS entry', () => {
    const unlabelled = db.auditAuthEvents
      .getAll()
      .map((event) => decodeAuthPayload(event.payloadJson ?? '')?.event_id)
      .filter((eventId): eventId is NonNullable<typeof eventId> =>
        Boolean(eventId)
      )
      .filter((eventId) => !(eventId in AUTH_EVENT_LABELS));

    expect(unlabelled).toEqual([]);
  });

  it('every seeded pact.account event has a matching ACCOUNT_EVENT_LABELS entry', () => {
    const unlabelled = db.auditAccountEvents
      .getAll()
      .map((event) => decodeAccountPayload(event.payloadJson ?? '')?.event_id)
      .filter((eventId): eventId is NonNullable<typeof eventId> =>
        Boolean(eventId)
      )
      .filter((eventId) => !(eventId in ACCOUNT_EVENT_LABELS));

    expect(unlabelled).toEqual([]);
  });

  it('every seeded pact.files event has a matching FILES_EVENT_LABELS entry', () => {
    const unlabelled = db.auditFilesEvents
      .getAll()
      .map((event) => decodeFilesPayload(event.payloadJson ?? '')?.event_type)
      .filter((eventType): eventType is NonNullable<typeof eventType> =>
        Boolean(eventType)
      )
      .filter((eventType) => !(eventType in FILES_EVENT_LABELS));

    expect(unlabelled).toEqual([]);
  });

  it('the mock seeder exercises every AUTH_EVENT_LABELS key at least once', () => {
    const seeded = new Set<string>(
      db.auditAuthEvents
        .getAll()
        .map((event) => decodeAuthPayload(event.payloadJson ?? '')?.event_id)
        .filter((eventId): eventId is NonNullable<typeof eventId> =>
          Boolean(eventId)
        )
    );

    expect(
      [...Object.keys(AUTH_EVENT_LABELS)].filter((k) => !seeded.has(k))
    ).toEqual([]);
  });

  it('the mock seeder exercises every ACCOUNT_EVENT_LABELS key at least once', () => {
    const seeded = new Set<string>(
      db.auditAccountEvents
        .getAll()
        .map((event) => decodeAccountPayload(event.payloadJson ?? '')?.event_id)
        .filter((eventId): eventId is NonNullable<typeof eventId> =>
          Boolean(eventId)
        )
    );

    expect(
      [...Object.keys(ACCOUNT_EVENT_LABELS)].filter((k) => !seeded.has(k))
    ).toEqual([]);
  });

  it('the mock seeder exercises every FILES_EVENT_LABELS key at least once', () => {
    const seeded = new Set<string>(
      db.auditFilesEvents
        .getAll()
        .map((event) => decodeFilesPayload(event.payloadJson ?? '')?.event_type)
        .filter((eventType): eventType is NonNullable<typeof eventType> =>
          Boolean(eventType)
        )
    );

    expect(
      [...Object.keys(FILES_EVENT_LABELS)].filter((k) => !seeded.has(k))
    ).toEqual([]);
  });
});
