import { createClient, type Client } from '@connectrpc/connect';
import { createGrpcTransport } from '@connectrpc/connect-node';
import { Client as PgClient } from 'pg';

import { AuthService } from '@/src/__codegen__/proto/auth_pb';

export const TEST_USER = {
  email: 'playwright-mfa@example.test',
  password: 'PlaywrightTotp!2024',
  displayName: 'Playwright MFA',
} as const;

const DEFAULT_GRPC = 'http://localhost:9090';
const DEFAULT_PG =
  'postgres://pact:pact@localhost:5432/pact_auth?sslmode=disable';

const grpcAddr = (): string =>
  process.env.PACT_AUTH_GRPC_ADDR_E2E ?? DEFAULT_GRPC;
const pgUrl = (): string =>
  process.env.PACT_AUTH_DATABASE_URL_E2E ?? DEFAULT_PG;

let cachedClient: Client<typeof AuthService> | undefined;

const getClient = (): Client<typeof AuthService> => {
  if (cachedClient) return cachedClient;
  const baseUrl = grpcAddr();
  cachedClient = createClient(AuthService, createGrpcTransport({ baseUrl }));

  return cachedClient;
};

const pgConnectionString = (): string => {
  const raw = pgUrl();

  return raw.replace(/[?&]sslmode=[^&]+/i, '');
};

const withPg = async <T>(fn: (pg: PgClient) => Promise<T>): Promise<T> => {
  const pg = new PgClient({ connectionString: pgConnectionString() });
  await pg.connect();
  try {
    return await fn(pg);
  } finally {
    await pg.end();
  }
};

type SeedIdentity = {
  email: string;
  password: string;
  displayName: string;
};

export const seedVerifiedUserWithCredentials = async (
  identity: SeedIdentity
): Promise<void> => {
  const client = getClient();
  try {
    await client.register({
      email: identity.email,
      password: identity.password,
      displayName: identity.displayName,
      returnTo: 'http://localhost:3000/dashboard',
    });
  } catch (err) {
    const isAlready =
      err instanceof Error &&
      (err.message.toLowerCase().includes('already') ||
        err.message.toLowerCase().includes('exists'));
    if (!isAlready) throw err;
  }

  await withPg(async (pg) => {
    const { rows } = await pg.query<{ id: string }>(
      'SELECT id FROM users WHERE email = $1',
      [identity.email]
    );
    if (rows.length === 0) {
      throw new Error(
        `seedVerifiedUserWithCredentials: user ${identity.email} not found after Register - is pact-auth wired to the right DB?`
      );
    }
    const userId = rows[0].id;

    await pg.query(
      `UPDATE users
         SET email_verified_at = COALESCE(email_verified_at, now())
       WHERE id = $1`,
      [userId]
    );

    await pg.query(
      `UPDATE password_credentials
         SET failed_attempts = 0,
             locked_until    = NULL
       WHERE user_id = $1`,
      [userId]
    );

    await pg.query(`DELETE FROM mfa_challenges WHERE user_id = $1`, [userId]);
    await pg.query(`DELETE FROM recovery_codes WHERE user_id = $1`, [userId]);
    await pg.query(`DELETE FROM mfa_factors WHERE user_id = $1`, [userId]);
  });
};

export const seedVerifiedUser = (): Promise<void> =>
  seedVerifiedUserWithCredentials(TEST_USER);

export const requestPasswordResetForEmail = async (
  email: string,
  returnTo = 'http://localhost:3000/reset-password'
): Promise<void> => {
  const client = getClient();
  await client.requestPasswordReset({ email, returnTo });
};

export const resetMfaState = async (): Promise<void> => {
  await withPg(async (pg) => {
    const { rows } = await pg.query<{ id: string }>(
      'SELECT id FROM users WHERE email = $1',
      [TEST_USER.email]
    );
    if (rows.length === 0) return;
    const userId = rows[0].id;

    await pg.query(`DELETE FROM mfa_challenges WHERE user_id = $1`, [userId]);
    await pg.query(`DELETE FROM recovery_codes WHERE user_id = $1`, [userId]);
    await pg.query(`DELETE FROM mfa_factors WHERE user_id = $1`, [userId]);
  });
};
