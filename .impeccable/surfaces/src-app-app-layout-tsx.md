---
version: 1
slug: "src-app-app-layout-tsx"
primary_target: "src/app/(app)/layout.tsx"
related_targets: []
---

Scope: whole authenticated app (shell, Hoje, Agenda, Pacientes e ficha, Sessão, Financeiro, Ajustes, documentos). Mode: operate. Audience: fisio autônomo, celular entre atendimentos e iPad na sessão. Job: saber o que fazer agora e registrar rápido. Constraints: PRODUCT.md; manter todas as funções, dados e rotas; reorganizar telas é permitido; evitar cara de spa/bem-estar.

## Direction contract

THESIS: O dia do fisio lido como fitas de kinesio aplicadas: faixas de ponta arredondada carregam horário, sessão e progresso. Recusa o painel de cartões brancos verde-azulado de todo sistema de clínica.

OWN-WORLD: Chão cinza frio de consultório (#F2F4F5), superfícies brancas com fio de 1px, tinta grafite #17191C para texto e botão primário. As cores da fita só existem dentro das faixas: ciano #0A93CC (pacote/agendada), magenta #D62E6E (agora, avulsa, alerta), preto (geriatria/destaque). Atkinson Hyperlegible para tudo, Red Hat Mono só para horas e números. Raio 16 em painéis, 10 em controles, faixas com raio total.

STORY: Abre o app e vê o próximo paciente grande, quanto falta e em que sessão do pacote está; toca para abrir a sessão ou mandar WhatsApp; desce e vê o dia numa régua de horas com uma linha magenta no agora; resolve as pendências.

FIRST VIEWPORT: Celular: data pequena no topo; painel do próximo paciente com hora em 56px mono, nome 24px, fita de segmentos do pacote e dois botões (Abrir sessão grafite, WhatsApp neutro); abaixo a régua do dia com faixas; barra inferior com cinco destinos.

FORM: candidato 5 de 7 da lista (fita de kinesio), seed: ea1300744f450a4a. Raises: só a próxima decisão grande (wayfinding); um gráfico dono do campo na ficha (catálogo); ações destrutivas isoladas (console); dados fixos em cada paciente (catálogo de mascotes); hierarquia por contraste de tamanho (espécime).

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
