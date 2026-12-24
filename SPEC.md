# Fisio — gestão de clínica de fisioterapia (V2)

Este arquivo manda. V1 fechada em sessão de "grilling" em 2026-12-16. V2 no mesmo dia: o dono achou a V1 simples demais ("poderia ter numa planilha") e pediu prontuário clínico de verdade e um app para usar no dia a dia, com base em pesquisa (COFFITO 414/2012, fichas de avaliação brasileiras, softwares como Physitrack/ZenFisio, escalas validadas e suas MCID).
Áreas: ortopedia/trauma, coluna/dor, respiratória/geriatria. Neuro ficou de fora.

## Escopo
- Uma clínica, um login (o próprio fisio). Roda na internet (Vercel + Neon).
- Telas para celular e iPad primeiro; funcionam no computador.
- Fora por ora: convênio, anexos, neuro, vários usuários, várias clínicas, 2FA.
- Visual: ver `DESIGN.md` (direção "fita de kinesio", 2026-12-16).

## Agendamento online (união com o Agendafácil, 2026-12-16)
O dono pediu "um app só". Base: o Fisio. Do Agendafácil veio só o agendamento pelo paciente; marketplace, planos, avaliações e fila de espera ficaram de fora.
- Página pública `/agendar` (sem login): mostra só horários livres, nunca nomes. O paciente escolhe dia e horário, informa nome e celular e aceita o termo LGPD.
- Horários: motor `src/lib/slots.ts` (copiado do Agendafácil, com testes) sobre a grade semanal (até 2 períodos por dia), os bloqueios, as sessões marcadas, a folga, a antecedência mínima e os dias à frente. Tudo fica em Ajustes, junto com o liga/desliga.
- O pedido vira sessão `SCHEDULED` com `requestedAt` e já ocupa o horário. Aparece em "Pedidos online" na Hoje e com contorno tracejado na agenda. Aceitar (`approvedAt`) liga a sessão ao pacote com sessões livres, se houver; recusar cancela e libera o horário.
- Telefone já cadastrado liga o pedido ao paciente existente; se não, cria paciente com CPF a completar. Máximo de 2 pedidos em aberto por paciente.
- Proteções: trava no banco contra dois pedidos no mesmo horário, campo isca contra robôs, limite de 5 pedidos por hora por IP (em memória; trocar por tabela se rodar em várias instâncias) e erros de banco nunca mostrados ao paciente.

## Segurança (dados de saúde / LGPD)
- E-mail + senha (bcrypt), sessão JWT que expira em 12h. Sem cadastro público: usuário criado por `npm run user:create`.
- Toda Server Action confere a sessão (`requireUser`). Middleware é só conveniência.
- Dado de paciente nunca vai para URL (exceto ids) nem para log.
- Nada é apagado de verdade: paciente é arquivado.

## Paciente
Nome, CPF, nascimento, sexo, telefone (WhatsApp), e-mail, profissão, responsável (menores), contato de emergência, encaminhado por, endereço, observações.
Ficha em abas: Resumo (alertas, quadro atual, objetivos marcáveis, gráfico de dor por sessão, escalas com MCID, próximas sessões, presença), Prontuário, Escalas, Exercícios, Documentos, Financeiro.

## Prontuário (COFFITO 414/2012: profissional com nome e CREFITO, cada procedimento com data, sigilo)
- Linha do tempo única por paciente; cada avaliação (inicial, reavaliação, alta) abre um capítulo.
- **Avaliação** por modelo (Ortopedia, Coluna, Respiratória/geriatria, Geral), seções recolhíveis: anamnese, bandeiras vermelhas (alerta de encaminhamento), mapa corporal da dor clicável, sinais vitais, inspeção/palpação, goniometria com % do normal (AAOS), força MRC 0–5, testes especiais por região, perimetria, neuro, respiratório, funcional, diagnóstico cinesiológico-funcional, prognóstico, plano, objetivos. Reavaliação já vem preenchida com a anterior. Impressão com rodapé CREFITO.
- **Escalas**: EVA, ODI, NDI, QuickDASH, LEFS, SPADI, Berg, TUG, sentar-levantar, preensão, Borg, mMRC. O app calcula o escore e compara com a MCID. Questionários com direitos autorais mostram só o nome do item; o fisio aplica a versão oficial e digita as notas.
- **Evolução SOAP** por sessão: dor 0–10, S, O, condutas (chips), exercícios, A, P. "Copiar condutas da sessão anterior". Editável; cada edição guarda a versão anterior (`EvolutionVersion`).

## Hoje (tela inicial)
Atendimentos do dia, números do mês (sessões, presença, recebido, atraso) e pendências: sessões sem desfecho, evoluções a escrever, pacotes acabando, aniversários da semana, pacientes sem retorno há 30+ dias.

## Agenda
- Grade de horários dia/semana (expediente nas configurações; amplia se houver sessão fora). Sobrepostas ficam lado a lado. Tocar num horário vazio agenda ali (desconta do pacote com sessões livres, se marcado).
- Lembretes: lista do dia seguinte com link wa.me pronto (sem API, sem custo) e marcação de "confirmado".
- Resumo na agenda: nome, diagnóstico (última avaliação), "sessão N de M" do pacote, dor da última sessão, trecho da última evolução.
- Sessões criadas antes; repetição por dias da semana + horário até N sessões; remarcáveis.
- Duração padrão (configurações, 50 min), editável. Sobreposição de horários permitida.
- Desfechos: **realizada**, **falta**, **cancelada** (avisou; nunca consome nem cobra).

## Financeiro
- **Pacote**: N sessões, preço total, parcelas iguais (resto de centavos na 1ª), vencimentos mensais a partir da compra; valor e data de cada parcela editáveis. Validade opcional — só avisa.
- Sessão de pacote consome quando realizada, ou quando falta **cobrada**.
- **Avulsa**: preço padrão (configurações), editável. Realizada ⇒ cobrança única vencendo no dia. Falta cobrada ⇒ idem.
- Desfazer o desfecho apaga a cobrança gerada se ainda não paga; se paga, bloqueia.
- Pagamento: data + forma (Pix, dinheiro, cartão de crédito, cartão de débito, transferência). Recibo imprimível por pagamento.
- Aba Financeiro por mês: receitas × despesas, resultado, ticket médio, gráfico de 6 meses, sessões/faltas/cancelamentos, novos pacientes, recebido por forma; atrasadas, vencendo em 7 dias; lançamento de despesas por categoria.

## Documentos
Atestado, declaração de comparecimento (escolhe a sessão), relatório fisioterapêutico (montado sozinho com avaliação, condutas mais usadas, escalas e objetivos) e termo de consentimento com LGPD. O texto é rascunho editável; emitido fica no prontuário e imprime com nome, CREFITO e assinatura.

## Exercícios para casa
Biblioteca de ~40 exercícios (instruções próprias) por região; programa com séries, repetições, tempo, frequência e observação. Imprime, envia link pelo WhatsApp e "progredir" copia o programa para ajustar. Link público `/p/[token]` (token aleatório de 24 bytes, sem login) mostra só o primeiro nome e pode ser desativado.

## Configurações
Nome, CPF, CREFITO do fisio, nome/telefone/endereço da clínica, preço da avulsa, duração padrão, início e fim do expediente.

## Técnica
Next 14 (App Router, Server Components + Server Actions), Prisma 6, Postgres (embarcado local na 5434; Neon em produção), NextAuth v4 credenciais, Tailwind. Fuso fixo America/Sao_Paulo. Dev na porta 3001.

## Como rodar (dev)
1. `npm run db:start` (deixe aberto) — Postgres embarcado na 5434, dados em %LOCALAPPDATA%\fisio-pgdata.
2. `npm run db:deploy` — aplica migrações. Nova migração: `npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --script` numa pasta nova em prisma/migrations (o `migrate dev` é interativo).
3. `npm run db:seed` — dados de demonstração (usuário/senha: SEED_EMAIL/SEED_PASSWORD do .env). Apaga tudo.
4. `npm run dev` → http://localhost:3001
5. Produção: `npm run user:create -- email "Nome" "senha"` cria o login real.

## Status
V2 implementada e verificada em 2026-12-16 (todas as telas respondem sem erro; Hoje, ficha com abas e gráficos, agenda em grade no iPad, agendar pela grade, link público de exercícios sem login e 404 se inválido, relatório automático). Banco local agora é `fisio_v2` (o antigo `fisio` ficou intacto). Falta: deploy (Vercel + Neon — contas do dono).

Histórico: V1 implementada e verificada no navegador em 2026-12-16 (login, agenda dia/semana, paciente, avaliação, pacote 3x, recorrência, desfechos, cobrança avulsa, bloqueio de estorno, evolução com versões, pagamento, recibo). Falta: deploy (Vercel + Neon — contas do dono).
