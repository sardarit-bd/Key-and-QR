'use client';

import { cn } from '@/lib/utils';

const SIZE_CLASSES = {
  compact: 'max-w-5xl',
  default: 'max-w-7xl',
  wide: 'max-w-[1400px]',
};

/**
 * Reusable User Dashboard page container.
 * Provides consistent horizontal alignment, responsive padding, and width control
 * without forcing fixed widths or decorative headers.
 */
export default function DashboardPageContainer({
  children,
  size = 'default',
  className = '',
  ...props
}) {
  return (
    <div
      className={cn(
        'mx-auto w-full px-4 sm:px-6 py-6',
        SIZE_CLASSES[size] || SIZE_CLASSES.default,
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
