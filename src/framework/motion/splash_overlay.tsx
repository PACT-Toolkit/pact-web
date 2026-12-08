'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';

import { SplashScreen } from './splash_screen';
import { wasShownThisSession } from './splash_screen/splash_throttle';

const INTRO_PARAM = 'intro';
const INTRO_VALUE = '1';
const PAGE_ROOT_ID = 'page-content';

const useInertWhileMounted = () => {
  useEffect(() => {
    const pageRoot = document.getElementById(PAGE_ROOT_ID);
    if (!pageRoot) return;
    pageRoot.inert = true;
    pageRoot.setAttribute('aria-hidden', 'true');

    return () => {
      pageRoot.inert = false;
      pageRoot.removeAttribute('aria-hidden');
    };
  }, []);
};

const SplashOverlayActive = ({ onClose }: { onClose: () => void }) => {
  useInertWhileMounted();

  return <SplashScreen onClose={onClose} />;
};

const SplashOverlayInner = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const introPresent = searchParams.get(INTRO_PARAM) === INTRO_VALUE;

  const [suppressed] = useState<boolean>(() =>
    introPresent ? wasShownThisSession() : false
  );

  useEffect(() => {
    if (!suppressed) return;
    const next = new URLSearchParams(searchParams.toString());
    next.delete(INTRO_PARAM);
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [suppressed]);

  if (!introPresent || suppressed) return null;

  const handleClose = () => {
    const next = new URLSearchParams(searchParams.toString());
    next.delete(INTRO_PARAM);
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  };

  return <SplashOverlayActive onClose={handleClose} />;
};

export const SplashOverlay = ({ enabled }: { enabled: boolean }) =>
  enabled ? (
    <Suspense fallback={null}>
      <SplashOverlayInner />
    </Suspense>
  ) : null;
