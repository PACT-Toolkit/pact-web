import { cn } from '@/src/lib/utils';

export const PAGE_CONTENT_MAX_WIDTH_CLASS = 'max-w-[96rem]';

interface PageContainerProps {
  children: React.ReactNode;
  className?: string;
}

export const PageContainer = ({ children, className }: PageContainerProps) => (
  <div
    className={cn(
      'mx-auto flex w-full flex-col gap-6 p-8',
      PAGE_CONTENT_MAX_WIDTH_CLASS,
      className
    )}
  >
    {children}
  </div>
);
