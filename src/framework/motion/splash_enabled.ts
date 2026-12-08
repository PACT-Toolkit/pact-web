import 'server-only';

export const parseSplashEnabled = (raw: string | undefined): boolean =>
  raw?.trim().toLowerCase() === 'enabled';

export const isSplashEnabled = (): boolean =>
  parseSplashEnabled(process.env.PACT_WEB_SPLASH);
