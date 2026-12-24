'use client';

import { Bell, BellOff } from 'lucide-react';
import { useEffect, useState } from 'react';

import { subscribePush, unsubscribePush } from '@/app/p/actions';
import { Button } from '@/components/ui/button';

type State = 'loading' | 'unsupported' | 'ios-install' | 'off' | 'on' | 'denied' | 'error';

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? '';

function keyBytes(b64: string) {
  const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

/** "Avisar minhas sessões": notificação do site 30 min antes de cada sessão, neste aparelho. */
export function PushOptIn({ token }: { token: string }) {
  const [state, setState] = useState<State>('loading');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone;
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !KEY) {
      setState(ios && !standalone ? 'ios-install' : 'unsupported');
      return;
    }
    if (Notification.permission === 'denied') return setState('denied');
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => setState(sub ? 'on' : 'off'))
      .catch(() => setState('unsupported'));
  }, []);

  async function turnOn() {
    setBusy(true);
    try {
      if ((await Notification.requestPermission()) !== 'granted') return setState('denied');
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(KEY) }));
      const res = await subscribePush(token, sub.toJSON());
      setState(res.ok ? 'on' : 'error');
    } catch {
      setState('error');
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    setBusy(true);
    try {
      const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
      if (sub) {
        await unsubscribePush(token, sub.endpoint);
        await sub.unsubscribe();
      }
      setState('off');
    } finally {
      setBusy(false);
    }
  }

  if (state === 'loading') return null;
  return (
    <section className="space-y-3 rounded-2xl border bg-card p-4 print:hidden" aria-labelledby="avisos">
      <h2 id="avisos" className="font-bold">
        Lembrete das suas sessões
      </h2>
      {state === 'on' && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="inline-flex items-center gap-2 text-[15px]">
            <Bell className="size-[18px] text-tape" aria-hidden /> Ativo neste aparelho: aviso 30 minutos antes
          </p>
          <Button variant="link" className="h-11 px-0 text-muted-foreground" onClick={turnOff} loading={busy}>
            Desativar
          </Button>
        </div>
      )}
      {state === 'off' && (
        <>
          <p className="text-[15px] text-muted-foreground">Receba uma notificação neste celular 30 minutos antes de cada sessão.</p>
          <Button onClick={turnOn} loading={busy} className="w-full sm:w-auto">
            <Bell /> Avisar minhas sessões
          </Button>
        </>
      )}
      {state === 'ios-install' && (
        <p className="text-[15px] text-muted-foreground">
          No iPhone, toque em <strong className="font-semibold text-foreground">Compartilhar</strong> e depois em{' '}
          <strong className="font-semibold text-foreground">Adicionar à Tela de Início</strong>. Abra os exercícios pelo ícone criado e ative o
          lembrete por lá.
        </p>
      )}
      {state === 'denied' && (
        <p className="inline-flex items-start gap-2 text-[15px] text-muted-foreground">
          <BellOff className="mt-0.5 size-[18px] shrink-0" aria-hidden /> As notificações estão bloqueadas para esta página. Libere nas configurações
          do navegador para receber o lembrete.
        </p>
      )}
      {state === 'unsupported' && <p className="text-[15px] text-muted-foreground">Este navegador não recebe notificações do site.</p>}
      {state === 'error' && (
        <p className="text-[15px] text-destructive">
          Não foi possível ativar agora. Tente de novo.{' '}
          <Button variant="link" className="h-11 px-0" onClick={turnOn} loading={busy}>
            Tentar de novo
          </Button>
        </p>
      )}
    </section>
  );
}
