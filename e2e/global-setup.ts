import { seedVerifiedUser, TEST_USER } from './lib/seed';

const globalSetup = async (): Promise<void> => {
  try {
    await seedVerifiedUser();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(
      [
        `e2e global-setup failed: ${msg}`,
        '',
        'This suite requires pact-auth + Postgres to be running. Bring them up:',
        '  cd ../pact-auth && make compose-up && make dev',
        '',
        'And - if you want emails captured to disk instead of Brevo - also:',
        '  cd ../pact-notify && make dev DOPPLER_CONFIG=dev_log',
        '',
        `Seed identity: ${TEST_USER.email}`,
      ].join('\n')
    );
  }
};

export default globalSetup;
