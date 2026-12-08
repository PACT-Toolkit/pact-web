export type MockUserType = 'admin' | 'auditor' | 'developer';

export const MOCK_USER_TYPES: readonly MockUserType[] = [
  'admin',
  'auditor',
  'developer',
];

export const MOCK_USER_TYPE_COOKIE = 'mock-user-type';

const DEFAULT_MOCK_USER_TYPE: MockUserType = 'admin';

const isMockUserTypeValue = (v: unknown): v is MockUserType =>
  typeof v === 'string' && (MOCK_USER_TYPES as readonly string[]).includes(v);

export const getMockUserType = (
  defaultValue: MockUserType = DEFAULT_MOCK_USER_TYPE
): MockUserType => {
  if (typeof document === 'undefined') return defaultValue;

  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${MOCK_USER_TYPE_COOKIE}=`));
  const raw = match?.slice(MOCK_USER_TYPE_COOKIE.length + 1);

  return isMockUserTypeValue(raw) ? raw : defaultValue;
};

export const setMockUserType = (type: MockUserType): void => {
  if (typeof document === 'undefined') return;

  document.cookie = `${MOCK_USER_TYPE_COOKIE}=${type}; path=/; SameSite=Lax`;
};
