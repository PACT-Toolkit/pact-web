import { SPLASH_SESSION_KEY } from './splash_screen.const';

const readStorage = (): Storage | null => {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
};

export const wasShownThisSession = (): boolean => {
  const storage = readStorage();
  if (!storage) return false;
  try {
    return storage.getItem(SPLASH_SESSION_KEY) !== null;
  } catch {
    return false;
  }
};

export const markShown = (): void => {
  const storage = readStorage();
  if (!storage) return;
  try {
    storage.setItem(SPLASH_SESSION_KEY, '1');
  } catch {}
};
