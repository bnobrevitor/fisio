// Lembrete automático 30 min antes da sessão, por três canais grátis:
// notificação do site (Web Push), e-mail (SMTP) e WhatsApp (Evolution API em servidor próprio).
import nodemailer from 'nodemailer';
import webpush from 'web-push';

import { db } from './db';
import { getSettings } from './queries';
import { fmtLocal } from './time';
import { waNumber } from './whatsapp';

/** Janela de envio: a sessão começa entre 5 e 35 min a partir de agora. Com o agendador a cada 5 min,
 * o lembrete sai por volta de 30 min antes, e um disparo perdido ainda pega o seguinte. */
const MIN_AHEAD = 5 * 60000;
const MAX_AHEAD = 35 * 60000;

export function isDue(startsAt: Date, now: Date) {
  const ahead = startsAt.getTime() - now.getTime();
  return ahead > MIN_AHEAD && ahead <= MAX_AHEAD;
}

export function soonText(firstName: string, startsAt: Date, clinic: string) {
  return `Olá, ${firstName}. Sua sessão de fisioterapia${clinic ? ` na ${clinic}` : ''} começa hoje às ${fmtLocal(startsAt, 'HH:mm')}. Até já`;
}

function evolution() {
  const url = process.env.EVOLUTION_URL?.replace(/\/+$/, '');
  const key = process.env.EVOLUTION_API_KEY;
  const instance = process.env.EVOLUTION_INSTANCE;
  return url && key && instance ? { url, key, instance: encodeURIComponent(instance) } : null;
}

export const remindersConfigured = () => evolution() !== null;

async function call(path: string, init?: RequestInit) {
  const cfg = evolution();
  if (!cfg) throw new Error('Envio pelo WhatsApp não configurado');
  const res = await fetch(`${cfg.url}${path.replace('{i}', cfg.instance)}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', apikey: cfg.key },
    signal: AbortSignal.timeout(15000),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Servidor do WhatsApp respondeu ${res.status}`);
  return res.json().catch(() => ({}));
}

export async function sendWhatsApp(phone: string, text: string) {
  const number = waNumber(phone);
  if (!number) throw new Error('Telefone inválido');
  await call('/message/sendText/{i}', { method: 'POST', body: JSON.stringify({ number, text }) });
}

/** 'open' quando o WhatsApp está conectado; outro valor ou erro quando não. */
export async function connectionState(): Promise<string> {
  const r = (await call('/instance/connectionState/{i}')) as { instance?: { state?: string } };
  return r.instance?.state ?? 'desconhecido';
}

// ---------- Notificação do site ----------

function vapid() {
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || 'mailto:contato@exemplo.com';
  return pub && priv ? { pub, priv, subject } : null;
}
export const pushConfigured = () => vapid() !== null;

type Sub = { id: string; endpoint: string; p256dh: string; auth: string };

/** Manda para cada aparelho; inscrição que o navegador encerrou (404/410) é apagada. Devolve quantos receberam. */
async function sendPush(subs: Sub[], payload: { title: string; body: string; url: string }) {
  const cfg = vapid();
  if (!cfg) return 0;
  let ok = 0;
  for (const s of subs) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), {
        vapidDetails: { subject: cfg.subject, publicKey: cfg.pub, privateKey: cfg.priv },
        TTL: 30 * 60,
        timeout: 10000,
      });
      ok++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await db.pushSubscription.delete({ where: { id: s.id } }).catch(() => {});
      else console.error(`lembrete: falha no push ${s.id}: ${code ?? (e as Error).message}`);
    }
  }
  return ok;
}

// ---------- E-mail ----------

export const emailConfigured = () => Boolean(process.env.SMTP_URL && process.env.SMTP_FROM);

let transport: nodemailer.Transporter | null = null;
export async function sendEmail(to: string, subject: string, text: string) {
  if (!emailConfigured()) throw new Error('E-mail não configurado');
  transport ??= nodemailer.createTransport(process.env.SMTP_URL!);
  await transport.sendMail({ from: process.env.SMTP_FROM, to, subject, text });
}

// ---------- Despachante ----------

export async function sendDueReminders(now = new Date()) {
  const channels = { push: pushConfigured(), email: emailConfigured(), whatsapp: remindersConfigured() };
  if (!channels.push && !channels.email && !channels.whatsapp) return { configured: false, sent: 0, failed: 0 };
  const settings = await getSettings();
  const sessions = await db.session.findMany({
    where: {
      status: 'SCHEDULED',
      reminderSentAt: null,
      startsAt: { gt: new Date(now.getTime() + MIN_AHEAD), lte: new Date(now.getTime() + MAX_AHEAD) },
      // Pedido online ainda não aprovado não é consulta marcada.
      OR: [{ requestedAt: null }, { approvedAt: { not: null } }],
      // A inscrição no push já é o consentimento; WhatsApp e e-mail pedem o aceite do cadastro.
      patient: { archivedAt: null, OR: [{ autoReminders: true }, { pushSubscriptions: { some: {} } }] },
    },
    select: {
      id: true,
      startsAt: true,
      patient: {
        select: {
          name: true,
          phone: true,
          email: true,
          autoReminders: true,
          pushSubscriptions: { select: { id: true, endpoint: true, p256dh: true, auth: true } },
          homePrograms: { where: { revokedAt: null }, orderBy: { createdAt: 'desc' }, take: 1, select: { token: true } },
        },
      },
    },
  });

  let sent = 0;
  let failed = 0;
  for (const s of sessions) {
    const p = s.patient;
    const usable =
      (channels.push && p.pushSubscriptions.length > 0) || (p.autoReminders && ((channels.email && !!p.email) || channels.whatsapp));
    if (!usable) continue; // ex.: aceitou só WhatsApp/e-mail, mas nenhum desses canais está ligado
    // Reserva antes de enviar: dois disparos simultâneos não mandam o mesmo lembrete.
    const claimed = await db.session.updateMany({ where: { id: s.id, reminderSentAt: null }, data: { reminderSentAt: now } });
    if (claimed.count === 0) continue;
    const text = soonText(p.name.split(' ')[0], s.startsAt, settings.clinicName);
    let delivered = 0;

    if (channels.push && p.pushSubscriptions.length) {
      const token = p.homePrograms[0]?.token;
      delivered += await sendPush(p.pushSubscriptions, { title: 'Sua sessão começa em 30 minutos', body: text, url: token ? `/p/${token}` : '/' });
    }
    if (p.autoReminders && channels.email && p.email) {
      try {
        await sendEmail(p.email, `Sua sessão de fisioterapia às ${fmtLocal(s.startsAt, 'HH:mm')}`, text);
        delivered++;
      } catch (e) {
        console.error(`lembrete: falha no e-mail da sessão ${s.id}: ${(e as Error).message}`);
      }
    }
    if (p.autoReminders && channels.whatsapp) {
      try {
        await sendWhatsApp(p.phone, text);
        delivered++;
      } catch (e) {
        console.error(`lembrete: falha no WhatsApp da sessão ${s.id}: ${(e as Error).message}`);
      }
    }

    if (delivered > 0) sent++;
    else {
      failed++;
      // Nenhum canal entregou: libera para o próximo disparo tentar de novo. Logs sem dado do paciente (LGPD).
      await db.session.update({ where: { id: s.id }, data: { reminderSentAt: null } });
    }
  }
  return { configured: true, channels, sent, failed };
}
