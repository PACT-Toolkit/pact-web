'use client';

import { QRCodeSVG } from 'qrcode.react';

import { cn } from '@/src/lib/utils';

type Props = {
  value: string;
  size?: number;
  level?: 'L' | 'M' | 'Q' | 'H';
  title?: string;
  testId?: string;
  className?: string;
};

export const QrCodeTile = ({
  value,
  size = 168,
  level = 'M',
  title,
  testId,
  className,
}: Props) => (
  <div className={cn('flex justify-center', className)}>
    <div data-testid={testId} className="rounded-lg bg-white p-4 shadow-sm">
      <QRCodeSVG
        value={value}
        size={size}
        level={level}
        title={title}
        marginSize={4}
      />
    </div>
  </div>
);
