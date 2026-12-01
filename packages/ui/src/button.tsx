import * as React from 'react';
import { Slot } from 'radix-ui';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from './cn.ts';

export const buttonStyles = cva(
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-md border text-sm font-medium no-underline transition-colors disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60 select-none',
  {
    variants: {
      variant: {
        primary: 'border-primary bg-primary px-4 text-surface hover:bg-primary-hover hover:border-primary-hover',
        secondary: 'border-control bg-surface px-4 text-ink hover:bg-raised',
        ghost: 'border-transparent bg-transparent px-3 text-link hover:bg-raised',
        night: 'border-accent-night bg-accent-night px-4 text-night hover:border-accent-night-hover hover:bg-accent-night-hover',
        'night-outline': 'border-line-night bg-transparent px-4 text-on-night hover:bg-night-2',
        danger: 'border-danger-solid bg-danger-solid px-4 text-surface hover:brightness-90',
      },
      size: { md: '', sm: 'min-h-9 px-3', lg: 'min-h-12 px-5 text-base' },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonStyles> {
  asChild?: boolean;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button({ className, variant, size, asChild, loading, children, disabled, type, ...props }, ref) {
  const Comp = asChild ? Slot.Root : 'button';
  return (
    <Comp
      ref={ref}
      className={cn(buttonStyles({ variant, size }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      type={asChild ? undefined : (type ?? 'button')}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading ? <Loader2 aria-hidden className="size-4 animate-spin-slow" /> : null}
          {children}
        </>
      )}
    </Comp>
  );
});
