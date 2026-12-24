import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

/** Selo em forma de faixa: fundo suave + texto na cor, para status. */
const badgeVariants = cva(
  'inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-[13px] leading-none',
  {
    variants: {
      variant: {
        default: 'bg-ink text-ink-foreground',
        secondary: 'bg-muted text-muted-foreground',
        outline: 'border border-input text-muted-foreground',
        primary: 'bg-primary-muted text-primary-muted-foreground',
        accent: 'bg-accent-muted text-accent-muted-foreground',
        success: 'bg-success-muted text-success',
        warning: 'bg-warning-muted text-warning',
        destructive: 'bg-destructive-muted text-destructive',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  // span, não div: o badge aparece dentro de <p> e <h1>, onde div quebra a hidratação.
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
