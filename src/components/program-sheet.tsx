import { PlayCircle } from 'lucide-react';

import { EXERCISES_BY_KEY, readProgramItems, youtubeId } from '@/lib/clinical/exercises';

/** Folha do programa de exercícios: usada no app, na impressão e no link do paciente. */
export function ProgramSheet({
  title,
  notes,
  items: raw,
  patientFirstName,
  therapist,
}: {
  title: string;
  notes: string;
  items: unknown;
  patientFirstName: string;
  therapist: string;
}) {
  const items = readProgramItems(raw);
  return (
    <article className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-muted-foreground">
          {patientFirstName} · orientado por {therapist || 'seu fisioterapeuta'}
        </p>
      </header>
      {notes && <p className="whitespace-pre-line rounded-lg bg-primary-muted p-3 text-sm">{notes}</p>}
      <ol className="space-y-3">
        {items.map((it, i) => {
          const lib = it.key ? EXERCISES_BY_KEY[it.key] : undefined;
          return (
            <li key={i} className="break-inside-avoid rounded-2xl border bg-card p-4">
              <p className="font-semibold">
                {i + 1}. {it.name}
              </p>
              {lib && <p className="mt-1 text-sm">{lib.how}</p>}
              <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium text-primary">
                {it.sets && <span>{it.sets} séries</span>}
                {it.reps && <span>{it.reps} repetições</span>}
                {it.hold && <span>manter {it.hold}</span>}
                {it.frequency && <span>{it.frequency}</span>}
              </p>
              {it.notes && <p className="mt-1 text-sm text-muted-foreground">{it.notes}</p>}
              {it.video && <ExerciseVideo url={it.video} name={it.name} />}
            </li>
          );
        })}
      </ol>
      <p className="text-xs text-muted-foreground">Se sentir dor forte, tontura ou falta de ar, pare e avise seu fisioterapeuta.</p>
    </article>
  );
}

function ExerciseVideo({ url, name }: { url: string; name: string }) {
  const yt = youtubeId(url);
  return (
    <div className="mt-3 space-y-2">
      {yt && (
        // youtube-nocookie: não grava cookies de rastreio até o paciente dar play.
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${yt}?rel=0`}
          title={`Vídeo: ${name}`}
          loading="lazy"
          allow="encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          className="aspect-video w-full rounded-[10px] border print:hidden"
        />
      )}
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary underline-offset-4 hover:underline ${yt ? 'hidden print:inline-flex' : ''}`}
      >
        <PlayCircle className="size-[18px]" aria-hidden /> Ver vídeo do exercício
        <span className="hidden break-all font-normal text-muted-foreground print:inline">{url}</span>
      </a>
    </div>
  );
}
