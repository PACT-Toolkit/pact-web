import { Code, ConnectError } from '@connectrpc/connect';
import { type NextRequest, NextResponse } from 'next/server';

import { getPactAuthClient } from '@/src/framework/auth/pact_auth/client';
import { mapPactAuthError } from '@/src/framework/auth/pact_auth/errors';
import { defaultReturnTo } from '@/src/framework/auth/pact_auth/return_to';
import {
  invalidJsonResponse,
  isString,
  readJsonBody,
} from '@/src/framework/auth/pact_auth/route_helpers';

export const runtime = 'nodejs';

type RegisterBody = {
  email?: unknown;
  password?: unknown;
  returnTo?: unknown;
  display_name?: unknown;
  displayName?: unknown;
};

const pickDisplayName = (body: RegisterBody): string => {
  if (isString(body.display_name) && body.display_name)
    return body.display_name;
  if (isString(body.displayName) && body.displayName) return body.displayName;

  return '';
};

export const POST = async (req: NextRequest) => {
  const body = await readJsonBody<RegisterBody>(req);
  if (body === null) {
    return invalidJsonResponse();
  }

  const { email, password, returnTo } = body;
  if (!isString(email) || !isString(password) || !email || !password) {
    return NextResponse.json(
      { error: 'email and password required' },
      { status: 400 }
    );
  }

  const displayName = pickDisplayName(body);
  if (!displayName) {
    return NextResponse.json(
      { error: 'display name is required' },
      { status: 400 }
    );
  }

  try {
    await getPactAuthClient().register({
      email,
      password,
      displayName,
      returnTo:
        isString(returnTo) && returnTo ? returnTo : defaultReturnTo(req),
    });
  } catch (err) {
    if (err instanceof ConnectError && err.code === Code.AlreadyExists) {
      return NextResponse.json(
        {
          code: 'email_already_registered',
          error: 'This email is already registered.',
        },
        { status: 409 }
      );
    }
    const { status, body } = mapPactAuthError(err);

    return NextResponse.json(body, { status });
  }

  return NextResponse.json({ ok: true });
};
