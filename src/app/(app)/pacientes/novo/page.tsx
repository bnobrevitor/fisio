import { PatientForm } from '@/components/patient-form';

export const metadata = { title: 'Novo paciente' };

export default function NovoPaciente() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Novo paciente</h1>
      <PatientForm />
    </div>
  );
}
