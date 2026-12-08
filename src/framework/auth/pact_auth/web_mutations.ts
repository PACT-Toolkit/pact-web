export class ApiError extends Error {
  readonly status: number;
  readonly info: { error?: string; code?: string } | null;

  constructor(
    status: number,
    info: { error?: string; code?: string } | null,
    fallback: string
  ) {
    super(info?.error ?? fallback);
    this.name = 'ApiError';
    this.status = status;
    this.info = info;
  }
}

export const postJson = async <TBody, TResp = void>(
  url: string,
  body: TBody | undefined,
  fallbackError: string
): Promise<TResp> => {
  const init: RequestInit = { method: 'POST' };
  if (body !== undefined) {
    init.headers = { 'Content-Type': 'application/json' };
    init.body = JSON.stringify(body);
  }
  const res = await fetch(url, init);
  if (!res.ok) {
    const info = (await res.json().catch(() => null)) as {
      error?: string;
      code?: string;
    } | null;
    throw new ApiError(res.status, info, fallbackError);
  }
  if (res.status === 204) return undefined as TResp;

  return (await res.json().catch(() => undefined)) as TResp;
};

export const AUTH_KEYS = {
  login: '/api/auth/login',
  register: '/api/auth/register',
  forgotPassword: '/api/auth/forgot-password',
  resetPassword: '/api/auth/reset-password',
  resendVerification: '/api/auth/resend-verification',
  passkeyRename: '/api/auth/passkey/rename',
  passkeyDelete: '/api/auth/passkey/delete',
  oauthUnlink: '/api/auth/oauth/unlink',
  mfaRevoke: '/api/auth/mfa/revoke',
  mfaRecoveryCodes: '/api/auth/mfa/recovery-codes',
  mfaEnrollBegin: '/api/auth/mfa/enroll/begin',
  mfaEnrollConfirm: '/api/auth/mfa/enroll/confirm',
  mfaVerify: '/api/auth/mfa/verify',
} as const;

export const apiErrorToFormError = (
  err: unknown
): { code: string | null; message: string } =>
  err instanceof ApiError
    ? { code: err.info?.code ?? null, message: err.message }
    : { code: null, message: 'Network error. Please try again.' };

export type LoginArg = { email: string; password: string };
export type LoginResult = { mfaRequired?: boolean; userId?: string };
export const loginFetcher = (
  url: string,
  { arg }: { arg: LoginArg }
): Promise<LoginResult> =>
  postJson<LoginArg, LoginResult>(
    url,
    arg,
    'Sign in failed. Please try again.'
  );

export type RegisterArg = {
  email: string;
  password: string;
  display_name: string;
};
export const registerFetcher = (
  url: string,
  { arg }: { arg: RegisterArg }
): Promise<void> =>
  postJson<RegisterArg>(url, arg, 'Registration failed. Please try again.');

export type ForgotPasswordArg = { email: string };
export const forgotPasswordFetcher = (
  url: string,
  { arg }: { arg: ForgotPasswordArg }
): Promise<void> =>
  postJson<ForgotPasswordArg>(url, arg, 'Request failed. Please try again.');

export type ResendVerificationArg = { email: string };
export const resendVerificationFetcher = (
  url: string,
  { arg }: { arg: ResendVerificationArg }
): Promise<void> =>
  postJson<ResendVerificationArg>(
    url,
    arg,
    "Couldn't resend. Please try again later."
  );

export type ResetPasswordArg = { token: string; password: string };
export type ResetPasswordResult = { mfaRequired?: boolean; userId?: string };
export const resetPasswordFetcher = (
  url: string,
  { arg }: { arg: ResetPasswordArg }
): Promise<ResetPasswordResult> =>
  postJson<ResetPasswordArg, ResetPasswordResult>(
    url,
    arg,
    'Reset failed. Please try again.'
  );

export type RenamePasskeyArg = { passkeyId: string; label: string };
export const renamePasskeyFetcher = (
  url: string,
  { arg }: { arg: RenamePasskeyArg }
) => postJson<RenamePasskeyArg>(url, arg, 'Could not rename passkey.');

export type DeletePasskeyArg = { passkeyId: string };
export const deletePasskeyFetcher = (
  url: string,
  { arg }: { arg: DeletePasskeyArg }
) => postJson<DeletePasskeyArg>(url, arg, 'Could not remove passkey.');

export type UnlinkIdentityArg = { provider: string };
export const unlinkIdentityFetcher = (
  url: string,
  { arg }: { arg: UnlinkIdentityArg }
) => postJson<UnlinkIdentityArg>(url, arg, 'Could not disconnect provider.');

export type RevokeFactorArg = { factorId: string };
export const revokeFactorFetcher = (
  url: string,
  { arg }: { arg: RevokeFactorArg }
) => postJson<RevokeFactorArg>(url, arg, 'Could not revoke factor.');

export type RegenerateRecoveryCodesResult = { recoveryCodes: string[] };
export const regenerateRecoveryCodesFetcher = (
  url: string
): Promise<RegenerateRecoveryCodesResult> =>
  postJson<undefined, RegenerateRecoveryCodesResult>(
    url,
    undefined,
    'Could not generate recovery codes.'
  );

export type BeginTotpEnrollmentResult = {
  factorId: string;
  secret: string;
  otpauthUrl: string;
};
export const beginTotpEnrollmentFetcher = (
  url: string
): Promise<BeginTotpEnrollmentResult> =>
  postJson<undefined, BeginTotpEnrollmentResult>(
    url,
    undefined,
    'Could not start authenticator enrollment.'
  );

export type VerifyMfaArg = { code: string; isRecovery?: boolean };
export const verifyMfaFetcher = (url: string, { arg }: { arg: VerifyMfaArg }) =>
  postJson<VerifyMfaArg>(url, arg, 'Could not verify the code.');

export type ConfirmTotpEnrollmentArg = { factorId: string; code: string };
export type ConfirmTotpEnrollmentResult = { recoveryCodes: string[] };
export const confirmTotpEnrollmentFetcher = (
  url: string,
  { arg }: { arg: ConfirmTotpEnrollmentArg }
): Promise<ConfirmTotpEnrollmentResult> =>
  postJson<ConfirmTotpEnrollmentArg, ConfirmTotpEnrollmentResult>(
    url,
    arg,
    'Could not confirm authenticator code.'
  );
