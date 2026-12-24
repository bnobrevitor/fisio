'use client';

import { signIn } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

import { Field } from '@/components/form';
import { TapeMark } from '@/components/tape';
import { Button } from '@/components/ui/button';
import { safeCallback } from '@/lib/safe-callback';

const WRONG = 'E-mail ou senha incorretos. Depois de 5 erros seguidos, o acesso fica bloqueado por 15 minutos';

function LoginForm() {
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(params.get('error') ? WRONG : null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const res = await signIn('credentials', {
      email: fd.get('email'),
      password: fd.get('password'),
      redirect: false,
    });
    if (res?.ok) window.location.href = safeCallback(params.get('callbackUrl'), window.location.origin);
    else {
      setError(WRONG);
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4 rounded-2xl border bg-card p-6">
      <div className="flex items-center gap-2.5 pb-2">
        <TapeMark />
        <span className="text-lg font-bold">Fisio</span>
      </div>
      <h1 className="text-2xl font-bold">Entrar</h1>
      <Field label="E-mail" name="email" type="email" autoComplete="username" required />
      <Field label="Senha" name="password" type="password" autoComplete="current-password" required />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" className="w-full" loading={loading}>
        Entrar
      </Button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
