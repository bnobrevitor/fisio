'use client';

import { useFormState, useFormStatus } from 'react-dom';

import type { FormState } from '@/app/actions';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

type Action = (state: FormState, fd: FormData) => Promise<FormState>;

/** Form ligado a uma Server Action que devolve { error } ou { ok }. */
export function ActionForm({
  action,
  children,
  className,
}: {
  action: Action;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, formAction] = useFormState(action, null);
  return (
    <form action={formAction} className={cn('space-y-4', className)}>
      {children}
      {state?.error && (
        <p role="alert" className="rounded-lg bg-destructive-muted px-3 py-2.5 text-sm text-destructive">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="rounded-lg bg-success-muted px-3 py-2.5 text-sm text-success">
          {state.ok}
        </p>
      )}
    </form>
  );
}

export function Submit({ children, ...props }: ButtonProps) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" loading={pending} {...props}>
      {children}
    </Button>
  );
}

type FieldProps = React.InputHTMLAttributes<HTMLInputElement> & { label: string; name: string; hint?: string };

export function Field({ label, name, hint, className, ...props }: FieldProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} {...props} />
      {hint && <p className="text-[13px] text-subtle">{hint}</p>}
    </div>
  );
}

type AreaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; name: string };

export function Area({ label, name, className, ...props }: AreaProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={name}>{label}</Label>
      <Textarea id={name} name={name} rows={3} {...props} />
    </div>
  );
}

type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; name: string };

/** Select nativo: no celular/iPad abre o seletor do sistema, que é o melhor ali. */
export function SelectField({ label, name, className, children, ...props }: SelectProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={name}>{label}</Label>
      <select
        id={name}
        name={name}
        className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base transition-[border-color,box-shadow] duration-150 hover:border-foreground/25 focus-visible:border-tape focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tape/25 focus-visible:ring-offset-0"
        {...props}
      >
        {children}
      </select>
    </div>
  );
}
