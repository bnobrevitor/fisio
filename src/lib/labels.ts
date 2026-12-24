import type { PaymentMethod, SessionStatus } from '@prisma/client';

export const statusLabel: Record<SessionStatus, string> = {
  SCHEDULED: 'Agendada',
  DONE: 'Realizada',
  NO_SHOW: 'Falta',
  CANCELLED: 'Cancelada',
};

export const methodLabel: Record<PaymentMethod, string> = {
  PIX: 'Pix',
  CASH: 'Dinheiro',
  CREDIT_CARD: 'Cartão de crédito',
  DEBIT_CARD: 'Cartão de débito',
  TRANSFER: 'Transferência',
};

export const weekdayShort = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function ageFrom(birth: Date | null, today = new Date()): number | null {
  if (!birth) return null;
  let age = today.getUTCFullYear() - birth.getUTCFullYear();
  const m = today.getUTCMonth() - birth.getUTCMonth();
  if (m < 0 || (m === 0 && today.getUTCDate() < birth.getUTCDate())) age--;
  return age;
}
