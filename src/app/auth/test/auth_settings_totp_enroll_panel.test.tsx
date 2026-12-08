import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import { server } from '@/mocks/server';
import { SWRTestProvider } from '@/mocks/swr_test_provider';
import { AuthSettingsTotpEnrollPanel } from '@/src/app/auth/ui/settings/AuthSettingsTotpEnrollPanel';
import { TOTP_QR_TEST_ID } from '@/src/app/auth/ui/settings/AuthSettingsTotpEnrollQrCode';
import { QrCodeTile } from '@/src/framework/qr';

const MOCK_SECRET = 'MOCKSECRETMOCKSECRETMOCK';
const MOCK_OTPAUTH_URL = `otpauth://totp/PACT:mock-user?secret=${MOCK_SECRET}&issuer=PACT`;

const renderPanel = () =>
  render(
    (
      <SWRTestProvider>
        <AuthSettingsTotpEnrollPanel
          onComplete={() => {}}
          onCancel={() => {}}
        />
      </SWRTestProvider>
    ) as ReactNode
  );

describe('AuthSettingsTotpEnrollPanel', () => {
  it('renders a scannable QR code plus the secret and its copy fallback once setup begins', async () => {
    server.use(
      http.post('*/api/auth/mfa/enroll/begin', () =>
        HttpResponse.json({
          factorId: 'factor-1',
          secret: MOCK_SECRET,
          otpauthUrl: MOCK_OTPAUTH_URL,
        })
      )
    );

    renderPanel();

    fireEvent.click(screen.getByTestId('totp-begin'));

    await waitFor(() =>
      expect(screen.getByTestId('totp-enroll-panel').dataset.stage).toBe(
        'verify'
      )
    );

    const qrTile = screen.getByTestId(TOTP_QR_TEST_ID);
    const { container: reference } = render(
      <QrCodeTile
        value={MOCK_OTPAUTH_URL}
        testId={TOTP_QR_TEST_ID}
        title="Authenticator app setup QR code"
      />
    );
    expect(qrTile.querySelector('svg')?.outerHTML).toBe(
      reference.querySelector('svg')?.outerHTML
    );

    expect(screen.getByTestId('totp-secret')).toHaveTextContent(MOCK_SECRET);
    expect(
      screen.getByRole('button', { name: 'Copy authenticator secret' })
    ).toBeInTheDocument();

    const otpauthUrlEl = screen.getByTestId('totp-otpauth-url');
    expect(otpauthUrlEl).toHaveClass('sr-only');
    expect(otpauthUrlEl).toHaveTextContent(MOCK_OTPAUTH_URL);
  });
});
