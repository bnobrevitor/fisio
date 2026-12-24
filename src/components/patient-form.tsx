import type { Patient } from '@prisma/client';

import { savePatient } from '@/app/actions';
import { ActionForm, Area, Field, SelectField, Submit } from '@/components/form';
import { formatCpf } from '@/lib/domain';
import { dateOnlyToISO } from '@/lib/time';

export function PatientForm({ patient }: { patient?: Patient }) {
  const v = (x: string | null | undefined) => x ?? undefined;
  return (
    <ActionForm action={savePatient.bind(null, patient?.id ?? null)} className="space-y-4 rounded-2xl border bg-card p-4">
      <Field label="Nome completo" name="name" defaultValue={patient?.name} required autoComplete="off" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="CPF" name="cpf" inputMode="numeric" defaultValue={patient && formatCpf(patient.cpf)} required />
        <Field
          label="Data de nascimento"
          name="birthDate"
          type="date"
          defaultValue={patient?.birthDate ? dateOnlyToISO(patient.birthDate) : undefined}
        />
        <SelectField label="Sexo" name="sex" defaultValue={patient?.sex ?? ''}>
          <option value="">—</option>
          <option value="F">Feminino</option>
          <option value="M">Masculino</option>
          <option value="O">Outro</option>
        </SelectField>
        <Field label="Telefone (WhatsApp)" name="phone" type="tel" defaultValue={patient?.phone} required />
        <Field label="E-mail" name="email" type="email" defaultValue={v(patient?.email)} />
        <Field label="Profissão" name="occupation" defaultValue={v(patient?.occupation)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Responsável (menores)" name="guardianName" defaultValue={v(patient?.guardianName)} />
        <Field label="Contato de emergência" name="emergencyContact" defaultValue={v(patient?.emergencyContact)} />
        <Field label="Encaminhado por (médico/indicação)" name="referredBy" defaultValue={v(patient?.referredBy)} />
        <Field label="Endereço" name="address" defaultValue={v(patient?.address)} />
      </div>
      <Area label="Observações" name="notes" defaultValue={v(patient?.notes)} />
      <label className="flex items-start gap-3 rounded-xl border p-3 text-[15px]">
        <input
          type="checkbox"
          name="autoReminders"
          defaultChecked={patient?.autoReminders ?? false}
          className="mt-0.5 size-5 shrink-0 accent-[hsl(var(--tape))]"
        />
        <span>
          Receber lembrete automático 30 minutos antes de cada sessão (WhatsApp e e-mail)
          <span className="block text-sm text-muted-foreground">Marque só com a concordância do paciente</span>
        </span>
      </label>
      <Submit>{patient ? 'Salvar alterações' : 'Cadastrar paciente'}</Submit>
    </ActionForm>
  );
}
