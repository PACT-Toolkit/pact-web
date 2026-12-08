import { type ImgHTMLAttributes } from 'react';

import { cn } from '@/src/lib/utils';

export const PactMark = ({
  className,
  alt = '',
  ...props
}: ImgHTMLAttributes<HTMLImageElement>) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img
    src="/assets/images/pact-mark.svg"
    alt={alt}
    className={cn('invert select-none dark:invert-0', className)}
    {...props}
  />
);
