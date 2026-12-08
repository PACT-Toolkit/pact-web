import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const DEFAULT_MAIL_DIR = path.resolve(
  __dirname,
  '../../../pact-notify/.dev-mail'
);

const mailDir = (): string =>
  process.env.PACT_NOTIFY_MAIL_DIR_E2E ?? DEFAULT_MAIL_DIR;

const sanitizeRecipient = (email: string): string =>
  email.replace('@', '_at_').replace(/[^A-Za-z0-9._-]/g, '_');

const TOKEN_RE = /[?&]token=([A-Za-z0-9._~-]+)/;

const RESET_TAG = 'password_reset';

export const readLatestResetToken = async (
  email: string,
  {
    timeoutMs = 10_000,
    pollIntervalMs = 250,
  }: { timeoutMs?: number; pollIntervalMs?: number } = {}
): Promise<string> => {
  const recipient = sanitizeRecipient(email);
  const deadline = Date.now() + timeoutMs;

  for (;;) {
    const token = await findLatestToken(recipient);
    if (token) return token;
    if (Date.now() >= deadline) {
      throw new Error(
        `readLatestResetToken: no captured password-reset email for ${email} found under ${mailDir()} within ${timeoutMs}ms - ` +
          'is pact-notify running with DOPPLER_CONFIG=dev_log?'
      );
    }
    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
  }
};

const findLatestToken = async (recipient: string): Promise<string | null> => {
  let entries: string[];
  try {
    entries = await readdir(mailDir());
  } catch {
    return null;
  }
  const candidates = entries
    .filter((name) => name.endsWith('.html') && name.includes(recipient))
    .sort()
    .reverse();

  for (const name of candidates) {
    const html = await readFile(path.join(mailDir(), name), 'utf8');
    if (!html.includes(RESET_TAG)) continue;
    const match = TOKEN_RE.exec(html);
    if (match) return match[1];
  }

  return null;
};
