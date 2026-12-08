'use client';

import { useSyncExternalStore } from 'react';

import { isWebAuthnSupported } from './webauthn';

const subscribe = (): (() => void) => () => {};
const getServerSnapshot = (): boolean => true;

export const useWebAuthnSupported = (): boolean =>
  useSyncExternalStore(subscribe, isWebAuthnSupported, getServerSnapshot);
