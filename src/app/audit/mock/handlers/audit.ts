import { http, HttpResponse, type RequestHandler } from 'msw';

import { db } from '@/mocks/data/dbFactory';
import {
  type AuditAnnotateDecisionRequest,
  type AuditAnnotateDecisionResponse,
  type AuditAuditEventResponse,
  type AuditListDecisionAnnotationsRequest,
  type AuditListDecisionAnnotationsResponse,
  type AuditRemoveDecisionAnnotationResponse,
} from '@/src/__codegen__/rest/audit';
import {
  decisionFilterParams,
  matchesControlFilter,
} from '@/src/app/audit/domain/audit_filters';
import {
  persistDecisionAnnotationRequestId,
  removeDecisionAnnotationRequestId,
} from '@/src/app/audit/mock/data/audit';
import {
  computeComplianceReport,
  computeControlStats,
  computeLargeComplianceReport,
  FAILING_REPORT_OFFSET,
  FAILING_REPORT_SINCE_BEFORE_UNIX,
  LARGE_REPORT_SINCE_BEFORE_UNIX,
} from '@/src/app/audit/mock/data/audit_compliance_aggregate';
import { MOCK_USER_ID } from '@/src/framework/helpers/environment';
import { operatorOnlyForbiddenResponse } from '@/src/framework/msw/operator_gate';
import { parseDecisionPayload } from '@/src/lib/decisions/decision_payload';

const MAX_ANNOTATION_REQUEST_IDS = 200;

const DEFAULT_REPORT_LIMIT = 50;
const MAX_REPORT_LIMIT = 200;

const optionalNumber = (value: string | null): number | undefined =>
  value === null ? undefined : Number(value);

export const handlers: RequestHandler[] = [
  http.get('*/v1/audit/events', ({ request }) => {
    const url = new URL(request.url);
    const topic = url.searchParams.get('topic') ?? '';
    const requestId = url.searchParams.get('requestId');
    const limit = Math.min(Number(url.searchParams.get('limit') ?? '50'), 200);
    const offset = Number(url.searchParams.get('offset') ?? '0');

    const controlFramework = url.searchParams.get('controlFramework');
    const controlId = url.searchParams.get('controlId');

    if (Boolean(controlFramework) !== Boolean(controlId)) {
      return HttpResponse.json(
        'controlFramework and controlId must be set together',
        { status: 400 }
      );
    }

    const decision = url.searchParams.get('decision');
    if (decision !== null && !decisionFilterParams(decision)) {
      return HttpResponse.json(
        'decision must be one of allow, block, canceled',
        { status: 400 }
      );
    }

    const pools: Record<string, AuditAuditEventResponse[]> = {
      'pact.auth': db.auditAuthEvents.getAll(),
      'pact.account': db.auditAccountEvents.getAll(),
      'pact.files': db.auditFilesEvents.getAll(),
      'pact.decisions': db.decisions.getAll(),
      'pact.policy': [],
    };

    const pool = topic ? (pools[topic] ?? []) : Object.values(pools).flat();

    const all = pool
      .filter((event) => !requestId || event.requestId === requestId)
      .filter(
        (event) =>
          !decision ||
          parseDecisionPayload(event.payloadJson ?? '')?.decision === decision
      )
      .filter((event) => {
        if (!controlFramework || !controlId) return true;
        const payload = parseDecisionPayload(event.payloadJson ?? '');

        return (
          payload !== null &&
          matchesControlFilter(payload, controlFramework, controlId)
        );
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt ?? 0).getTime() -
          new Date(a.createdAt ?? 0).getTime()
      );

    const page = all.slice(offset, offset + limit);

    return HttpResponse.json({ events: page, total: all.length });
  }),

  http.get('*/v1/audit/control-stats', ({ request }) => {
    const forbidden = operatorOnlyForbiddenResponse();
    if (forbidden) return forbidden;

    const { searchParams } = new URL(request.url);

    return HttpResponse.json(
      computeControlStats(db.decisions.getAll(), {
        sinceUnix: optionalNumber(searchParams.get('sinceUnix')),
        untilUnix: optionalNumber(searchParams.get('untilUnix')),
      })
    );
  }),

  http.get('*/v1/audit/compliance-report', ({ request }) => {
    const forbidden = operatorOnlyForbiddenResponse();
    if (forbidden) return forbidden;

    const { searchParams } = new URL(request.url);
    const sinceUnix = optionalNumber(searchParams.get('sinceUnix'));
    const untilUnix = optionalNumber(searchParams.get('untilUnix'));
    const limit = Math.min(
      Number(searchParams.get('limit') ?? DEFAULT_REPORT_LIMIT),
      MAX_REPORT_LIMIT
    );
    const offset = Number(searchParams.get('offset') ?? '0');

    if (
      sinceUnix !== undefined &&
      untilUnix !== undefined &&
      sinceUnix < LARGE_REPORT_SINCE_BEFORE_UNIX
    ) {
      if (
        sinceUnix < FAILING_REPORT_SINCE_BEFORE_UNIX &&
        offset >= FAILING_REPORT_OFFSET
      ) {
        return HttpResponse.json({ error: 'boom' }, { status: 500 });
      }

      return HttpResponse.json(
        computeLargeComplianceReport(
          { sinceUnix, untilUnix },
          { limit, offset }
        )
      );
    }

    return HttpResponse.json(
      computeComplianceReport(db.decisions.getAll(), {
        sinceUnix,
        untilUnix,
        limit,
        offset,
      })
    );
  }),

  http.post('*/v1/audit/annotations', async ({ request }) => {
    const body = (await request.json()) as AuditAnnotateDecisionRequest;

    if (!body.requestId) {
      return HttpResponse.json('requestId is required', { status: 400 });
    }
    if (body.kind !== 'false_positive') {
      return HttpResponse.json('kind must be "false_positive"', {
        status: 400,
      });
    }

    const existing = db.auditAnnotations.findFirst(
      (annotation) =>
        annotation.requestId === body.requestId &&
        annotation.kind === body.kind &&
        annotation.actor === MOCK_USER_ID
    );
    if (!existing) {
      db.auditAnnotations.create({
        requestId: body.requestId,
        kind: body.kind,
      });
      persistDecisionAnnotationRequestId(body.requestId);
    }

    const response: AuditAnnotateDecisionResponse = { created: !existing };

    return HttpResponse.json(response);
  }),

  http.delete('*/v1/audit/annotations', ({ request }) => {
    const url = new URL(request.url);
    const requestId = url.searchParams.get('requestId');
    const kind = url.searchParams.get('kind');

    if (!requestId) {
      return HttpResponse.json('requestId is required', { status: 400 });
    }
    if (kind !== 'false_positive') {
      return HttpResponse.json('kind must be "false_positive"', {
        status: 400,
      });
    }

    const existing = db.auditAnnotations.findFirst(
      (annotation) =>
        annotation.requestId === requestId &&
        annotation.kind === kind &&
        annotation.actor === MOCK_USER_ID
    );
    if (existing) {
      db.auditAnnotations.delete(
        (annotation) =>
          annotation.requestId === requestId &&
          annotation.kind === kind &&
          annotation.actor === MOCK_USER_ID
      );
      removeDecisionAnnotationRequestId(requestId);
    }

    const response: AuditRemoveDecisionAnnotationResponse = {
      removed: Boolean(existing),
    };

    return HttpResponse.json(response);
  }),

  http.post('*/v1/audit/annotations/query', async ({ request }) => {
    const body = (await request.json()) as AuditListDecisionAnnotationsRequest;
    const requestIds = body.requestIds ?? [];

    if (requestIds.length === 0) {
      return HttpResponse.json('requestIds must contain at least one id', {
        status: 400,
      });
    }
    if (requestIds.length > MAX_ANNOTATION_REQUEST_IDS) {
      return HttpResponse.json(
        `requestIds must contain at most ${MAX_ANNOTATION_REQUEST_IDS} ids`,
        { status: 400 }
      );
    }

    const idSet = new Set(requestIds);
    const response: AuditListDecisionAnnotationsResponse = {
      annotations: db.auditAnnotations
        .getAll()
        .filter((annotation) => idSet.has(annotation.requestId ?? '')),
    };

    return HttpResponse.json(response);
  }),
];
