# Fisio

App de gestão de uma clínica de fisioterapia com um único fisioterapeuta: prontuário (COFFITO 414/2012),
agenda, agendamento online, exercícios para casa, documentos e financeiro. Usado no celular e no iPad.
Interface e textos em português do Brasil. Converse com o dono em português.

**`SPEC.md` manda** no comportamento do produto. **`DESIGN.md`** manda no visual (direção "fita de kinesio").
`PRODUCT.md` descreve o produto e o público. Em caso de conflito com este arquivo, o código atual vale para
segurança (ver "Segurança" abaixo, que é mais novo que o SPEC).

## Stack

Next.js 14 (App Router, Server Components, Server Actions) · TypeScript · Prisma 6 + PostgreSQL ·
NextAuth v4 (credentials, JWT) · Tailwind · zod v4 · date-fns-tz · lucide-react · Vitest.
Destino de produção: Vercel + Neon (ainda não publicado).

## Comandos

```sh
npm run db:start     # Postgres embutido local (porta 5434, banco fisio_v2); deixe rodando em segundo plano
npm run dev          # app em http://localhost:3001
npm run typecheck    # tsc --noEmit
npm run lint
npm test             # vitest (tests/unit)
npm run db:deploy    # aplica migrações
npm run user:create -- email "Nome" "senha-com-10+"   # cria usuário ou troca senha (derruba sessões abertas)
npm run db:seed      # dados de demonstração; exige SEED_EMAIL e SEED_PASSWORD no .env
```

Antes de dizer que algo está pronto: `typecheck`, `lint` e `test` limpos, e a tela conferida no navegador.

## Ambiente (Windows)

- O projeto fica em `C:\dev\fisio`, **fora do OneDrive** (o OneDrive quebra o `.next` com EINVAL readlink).
- `prisma generate` falha com o servidor de dev rodando (arquivo travado): pare o `npm run dev` antes.
- Migração nova: edite `prisma/schema.prisma`, gere o SQL com
  `npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --script`,
  salve em `prisma/migrations/<AAAAMMDDhhmmss>_<nome>/migration.sql` e aplique com `npm run db:deploy`.
  Renomear coluna: escreva o SQL à mão (`RENAME COLUMN`), o diff apagaria os dados.
- **Nunca** rode `prisma migrate reset` nem apague dados sem o OK explícito do dono.
- `AUTH_DISABLED=1` no `.env` abre o app sem login, **só em desenvolvimento** (ignorado em produção).

## Mapa do código

- `src/app/(app)/` telas internas (exigem login): Hoje, agenda, pacientes, exercícios, financeiro, lembretes, configurações.
- `src/app/actions.ts` todas as Server Actions internas; cada uma começa com `await requireUser()`.
- Rotas **públicas** (sem login, as únicas):
  - `/agendar` + `src/app/agendar/actions.ts`: pedido de horário pelo paciente.
  - `/p/[token]` + `src/app/p/actions.ts`: programa de exercícios, "Fiz hoje" e inscrição em notificação.
    O token (192 bits) é a única credencial; "Desativar link" (`revokedAt`) precisa ser respeitado em toda leitura.
  - `/api/lembretes/enviar`: chamada pelo agendador externo com `Authorization: Bearer CRON_SECRET`.
- `src/lib/auth.ts` login, bloqueio por tentativas, `requireUser()` (confere `sessionVersion` no banco).
- `src/lib/slots.ts` motor de horários (puro, testado). `src/lib/booking.ts` liga o motor ao banco.
- `src/lib/reminders.ts` lembrete 30 min antes: notificação do site (Web Push), e-mail (SMTP) e WhatsApp
  (Evolution API em servidor próprio). Guia de instalação: `docs/LEMBRETES-WHATSAPP.md`.
- `src/lib/clinical/` avaliação, escalas (escore e MCID), exercícios.
- `src/lib/time.ts` datas e fuso (America/Sao_Paulo). Use estas funções, não `new Date()` solto para dia local.
- `src/components/` componentes da casa (`form.tsx`, `ui/`, `tape.tsx`...). Reuse-os antes de criar outros.

## Segurança (dados de saúde, LGPD)

- Dado de paciente **nunca** em URL (só ids) e **nunca** em log. Logs de erro levam só ids.
- Nada é apagado de verdade: paciente é arquivado.
- Toda página e Server Action interna chama `requireUser()`; o middleware é só conveniência.
- Sem cadastro público. Login: 5 erros seguidos bloqueiam por 15 min; trocar a senha sobe `sessionVersion`.
- Depois do login, o redirecionamento passa por `safeCallback` (só caminhos do próprio site).
- Agendamento online: limite por IP pelo valor do proxy (`x-real-ip`/último `X-Forwarded-For`), teto global
  de 15 pedidos pendentes, paciente existente só quando telefone **e** nome batem, só horários da grade.
- Lembrete por WhatsApp/e-mail só com o aceite do paciente no cadastro (`autoReminders`).
  A inscrição em notificação do site é o próprio consentimento. Endpoint de push só de serviços dos navegadores
  (`src/lib/push-endpoint.ts`), para o servidor não fazer POST para qualquer endereço.
- Segredos ficam no `.env` (nunca no git). Modelo das variáveis: `.env.example`.

## Regras de trabalho

- Não faça commit, push ou deploy sem o dono pedir.
- Mudança pequena e completa: siga os padrões que já existem, sem dependência nova para poucas linhas.
- Lógica nova que não é trivial (regra de negócio, segurança, dinheiro, datas) ganha teste em `tests/unit`.
- Textos de interface: frase curta, sem ponto final em rótulos e botões, sem exclamação.
