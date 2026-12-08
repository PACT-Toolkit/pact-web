'use client';

import { useSyncExternalStore } from 'react';

import {
  hasPasskeyHintLocally,
  isPasskeyPromptDismissed,
  isWebAuthnSupported,
  subscribePasskeyPromptState,
} from './webauthn';

const getClientSnapshot = (): boolean => {
  if (!isWebAuthnSupported()) return true;
  if (hasPasskeyHintLocally()) return true;
  if (isPasskeyPromptDismissed()) return true;

  return false;
};

const getServerSnapshot = (): boolean => true;

export const usePasskeyPromptHidden = (): boolean =>
  useSyncExternalStore(
    subscribePasskeyPromptState,
    getClientSnapshot,
    getServerSnapshot
  );
