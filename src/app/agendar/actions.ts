'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { z } from 'zod';

import { createBookingRequest } from '@/lib/booking';
import { fmtLocal } from '@/lib/time';

// Ação PÚBLICA (sem login): tudo que chega aqui é não confiável.
export type BookingState = { error?: string; done?: { when: string; label: string } } | null;

const schema = z.object({
  startsAt: z.string().datetime({ message: 'Escolha um horário' }),
  name: z.string().trim().min(3, 'Informe seu nome completo').max(120, 'Nome muito longo'),
  phone: z
    .string()
    .trim()
    .refine((v) => /^\d{10,11}$/.test(v.replace(/\D/g, '')), 'Informe um celular com DDD'),
  consent: z.literal('on', { message: 'É preciso aceitar o uso dos seus dados para o agendamento' }),
});

// shortcut: limite em memória por IP (some ao reiniciar, não vale entre instâncias); o teto global
// de pedidos à espera (MAX_PENDING_REQUESTS em lib/booking.ts) é a barreira que vale entre instâncias.
const hits = new Map<string, number[]>();
function rateLimited(ip: string, now: number) {
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] >= 3600_000) hits.delete(k);
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3600_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 5;
}

/** IP de quem chama, pelo valor que o proxy grava (x-real-ip na Vercel) ou o último do X-Forwarded-For,
 * nunca o primeiro: esse o próprio visitante escolhe. */
function clientIp() {
  const h = headers();
  return h.get('x-real-ip')?.trim() || h.get('x-forwarded-for')?.split(',').pop()?.trim() || 'local';
}

export async function requestBooking(_: BookingState, fd: FormData): Promise<BookingState> {
  // Campo isca: invisível para pessoas; robôs costumam preencher.
  if (String(fd.get('website') ?? '')) return { error: 'Não foi possível enviar o pedido' };

  if (rateLimited(clientIp(), Date.now())) return { error: 'Muitos pedidos seguidos. Tente de novo mais tarde.' };

  const parsed = schema.safeParse(Object.fromEntries(fd.entries()));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Dados inválidos' };

  try {
    const s = await createBookingRequest({
      name: parsed.data.name,
      phone: parsed.data.phone,
      startsAt: new Date(parsed.data.startsAt),
    });
    revalidatePath('/', 'layout');
    return { done: { when: s.startsAt.toISOString(), label: fmtLocal(s.startsAt, "EEEE, dd/MM 'às' HH:mm") } };
  } catch (e) {
    // Mensagens próprias (horário ocupado etc.) são seguras de mostrar; erro de banco não.
    const msg = e instanceof Error && !/prisma|database|constraint/i.test(e.message) ? e.message : 'Não foi possível enviar o pedido';
    return { error: msg };
  }
}
