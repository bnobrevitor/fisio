// Links wa.me: abre o WhatsApp do fisio com a mensagem pronta. Sem API, sem custo.
import { fmtLocal } from './time';

/** Telefone BR → só dígitos com DDI 55. null se não parece um celular/fixo válido. */
export function waNumber(phone: string): string | null {
  const d = phone.replace(/\D/g, '');
  if (d.length === 10 || d.length === 11) return `55${d}`;
  if ((d.length === 12 || d.length === 13) && d.startsWith('55')) return d;
  return null;
}

export function waLink(phone: string, text: string): string | null {
  const n = waNumber(phone);
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : null;
}

export function reminderText(firstName: string, startsAt: Date, clinic: string) {
  const quando = fmtLocal(startsAt, "EEEE, dd/MM 'às' HH:mm");
  return `Olá, ${firstName}! Lembrando da sua sessão de fisioterapia${clinic ? ` na ${clinic}` : ''} ${quando}. Pode confirmar sua presença? 🙂`;
}
