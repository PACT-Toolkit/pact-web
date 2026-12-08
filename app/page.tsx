import { redirect } from 'next/navigation';

import { validateSessionFromCookies } from '@/src/framework/auth/pact_auth/session';
import { isSplashEnabled } from '@/src/framework/motion/splash_enabled';

const HomePage = async () => {
  const session = await validateSessionFromCookies();
  const intro = isSplashEnabled() ? '?intro=1' : '';
  redirect(`${session ? '/dashboard' : '/login'}${intro}`);
};

export default HomePage;
