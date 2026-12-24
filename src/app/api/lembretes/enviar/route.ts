import { timingSafeEqual } from 'node:crypto';

import { sendDueReminders } from '@/lib/reminders';

export const dynamic = 'force-dynamic';

/** Chamado a cada 5 min pelo agendador (cron-job.org) com Authorization: Bearer CRON_SECRET. */
async function handle(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 24) return Response.json({ error: 'CRON_SECRET não configurado' }, { status: 503 });
  const got = Buffer.from(req.headers.get('authorization') ?? '');
  const want = Buffer.from(`Bearer ${secret}`);
  if (got.length !== want.length || !timingSafeEqual(got, want)) return Response.json({ error: 'Não autorizado' }, { status: 401 });
  return Response.json(await sendDueReminders());
}

export const GET = handle;
export const POST = handle;
