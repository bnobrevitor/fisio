'use client';

import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

import type { FormState } from '@/app/actions';
import { ActionForm, Submit } from '@/components/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { EXERCISE_REGIONS, EXERCISES, type ProgramItem } from '@/lib/clinical/exercises';
import { cn } from '@/lib/utils';

type Action = (s: FormState, fd: FormData) => Promise<FormState>;

export function ProgramBuilder({ action, initialItems = [] }: { action: Action; initialItems?: ProgramItem[] }) {
  const [title, setTitle] = useState('Exercícios para casa');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<ProgramItem[]>(initialItems);
  const [region, setRegion] = useState(EXERCISE_REGIONS[0]);

  const add = (e: (typeof EXERCISES)[number]) =>
    setItems((l) => [...l, { key: e.key, name: e.name, sets: e.sets, reps: e.reps, hold: e.hold ?? '', frequency: '1x ao dia', notes: '' }]);
  const upd = (i: number, patch: Partial<ProgramItem>) => setItems((l) => l.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const move = (i: number, dir: -1 | 1) =>
    setItems((l) => {
      const j = i + dir;
      if (j < 0 || j >= l.length) return l;
      const c = [...l];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });
  const inProgram = new Set(items.map((i) => i.key));

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
      <section className="space-y-3 rounded-2xl border bg-card p-4">
        <h2 className="font-semibold">Biblioteca</h2>
        <div className="flex flex-wrap gap-1.5">
          {EXERCISE_REGIONS.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={r === region}
              onClick={() => setRegion(r)}
              className={cn(
                'flex h-9 items-center rounded-full border px-3.5 text-sm transition-colors duration-150',
                r === region ? 'border-transparent bg-primary-muted text-primary-muted-foreground' : 'text-muted-foreground hover:bg-muted',
              )}
            >
              {r}
            </button>
          ))}
        </div>
        <ul className="divide-y">
          {EXERCISES.filter((e) => e.region === region).map((e) => (
            <li key={e.key} className="flex items-start gap-2 py-2">
              <div className="flex-1">
                <p className="text-sm font-medium">{e.name}</p>
                <p className="text-xs text-muted-foreground">{e.how}</p>
              </div>
              <button
                type="button"
                onClick={() => add(e)}
                disabled={inProgram.has(e.key)}
                className="rounded-md border px-2 py-1 text-sm text-primary disabled:opacity-40"
                aria-label={`Adicionar ${e.name}`}
              >
                <Plus className="size-4" />
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="inline-flex items-center gap-1 text-sm text-primary"
          onClick={() => setItems((l) => [...l, { name: '', sets: '3', reps: '10', hold: '', frequency: '1x ao dia', notes: '' }])}
        >
          <Plus className="size-4" /> Exercício personalizado
        </button>
      </section>

      <ActionForm action={action} className="space-y-3 rounded-2xl border bg-card p-4">
        <input type="hidden" name="payload" value={JSON.stringify({ title, notes, items })} />
        <div className="space-y-1.5">
          <Label htmlFor="ptitle">Título</Label>
          <Input id="ptitle" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <h2 className="font-semibold">Programa ({items.length})</h2>
        {items.length === 0 && <p className="text-sm text-muted-foreground">Adicione exercícios da biblioteca.</p>}
        <ol className="space-y-2">
          {items.map((it, i) => (
            <li key={i} className="space-y-2 rounded-lg border p-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-muted-foreground">{i + 1}.</span>
                <Input className="h-9 flex-1" value={it.name} onChange={(e) => upd(i, { name: e.target.value })} aria-label="Nome do exercício" placeholder="Nome do exercício" />
                <button type="button" aria-label="Subir" onClick={() => move(i, -1)}>
                  <ArrowUp className="size-4 text-muted-foreground" />
                </button>
                <button type="button" aria-label="Descer" onClick={() => move(i, 1)}>
                  <ArrowDown className="size-4 text-muted-foreground" />
                </button>
                <button type="button" aria-label="Remover" onClick={() => setItems((l) => l.filter((_, k) => k !== i))}>
                  <Trash2 className="size-4 text-muted-foreground" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(
                  [
                    ['sets', 'Séries'],
                    ['reps', 'Repetições'],
                    ['hold', 'Manter'],
                    ['frequency', 'Frequência'],
                  ] as const
                ).map(([k, l]) => (
                  <label key={k} className="space-y-1 text-xs text-muted-foreground">
                    {l}
                    <Input className="h-9" value={it[k]} onChange={(e) => upd(i, { [k]: e.target.value })} />
                  </label>
                ))}
              </div>
              <Input className="h-9" placeholder="Observação (carga, cuidados…)" value={it.notes} onChange={(e) => upd(i, { notes: e.target.value })} aria-label="Observação" />
              <Input
                className="h-9"
                type="url"
                inputMode="url"
                placeholder="Link do vídeo (YouTube, Drive…)"
                value={it.video ?? ''}
                onChange={(e) => upd(i, { video: e.target.value })}
                aria-label="Link do vídeo"
              />
            </li>
          ))}
        </ol>
        <div className="space-y-1.5">
          <Label htmlFor="pnotes">Orientações gerais</Label>
          <Textarea id="pnotes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ex.: pare se a dor passar de 5/10." />
        </div>
        <Submit disabled={!items.length}>Salvar programa</Submit>
      </ActionForm>
    </div>
  );
}
