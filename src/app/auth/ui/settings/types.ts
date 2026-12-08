export type MfaFactor = {
  factorId: string;
  type: string;
  label: string;
  verified: boolean;
  createdAt: Date;
};

export type Passkey = {
  passkeyId: string;
  label: string;
  createdAt: Date;
  lastUsedAt: Date | null;
};

export type OAuthIdentitySummary = {
  provider: string;
  providerUid: string;
  connectedAt: Date;
};
