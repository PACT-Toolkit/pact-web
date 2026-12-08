'use client';

import { QrCodeTile } from '@/src/framework/qr';

type Props = {
  value: string;
};

export const TOTP_QR_TEST_ID = 'totp-qr-code';
const TOTP_QR_TITLE = 'Authenticator app setup QR code';

export const AuthSettingsTotpEnrollQrCode = ({ value }: Props) => (
  <QrCodeTile value={value} testId={TOTP_QR_TEST_ID} title={TOTP_QR_TITLE} />
);
