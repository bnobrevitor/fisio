---
name: Fisio
description: Prontuário e gestão de clínica para o fisio autônomo, com o dia lido como fitas de kinesio.
colors:
  floor: "#F2F4F5"
  ink: "#17191C"
  surface: "#FFFFFF"
  surface-step: "#EAECEE"
  ink-secondary: "#5A6168"
  ink-subtle: "#666C71"
  cyan-text: "#096995"
  cyan-wash: "#E0F2FB"
  cyan-wash-text: "#054E71"
  tape-cyan: "#0A92CD"
  magenta: "#C52660"
  magenta-wash: "#FBE9F0"
  magenta-wash-text: "#8C1742"
  tape-magenta: "#D62E6C"
  success: "#197151"
  success-wash: "#E6F4EF"
  destructive: "#BC2924"
  destructive-wash: "#FDEDED"
typography:
  figure-hero:
    fontFamily: "Red Hat Mono, ui-monospace, monospace"
    fontSize: "56px"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  figure:
    fontFamily: "Red Hat Mono, ui-monospace, monospace"
    fontSize: "14px"
    fontWeight: 400
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
  headline:
    fontFamily: "Atkinson Hyperlegible, ui-sans-serif, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.25
  title:
    fontFamily: "Atkinson Hyperlegible, ui-sans-serif, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1.33
  section:
    fontFamily: "Atkinson Hyperlegible, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 700
  body:
    fontFamily: "Atkinson Hyperlegible, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Atkinson Hyperlegible, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
rounded:
  sm: "6px"
  md: "8px"
  lg: "10px"
  block-strip: "14px"
  2xl: "16px"
  full: "9999px"
spacing:
  gap-strip: "4px"
  sm: "8px"
  md: "16px"
  panel: "20px"
  panel-lg: "24px"
  page-md: "32px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    height: "44px"
    padding: "0 16px"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    height: "44px"
    padding: "0 16px"
  button-ghost:
    textColor: "{colors.ink-secondary}"
    rounded: "{rounded.lg}"
    height: "36px"
    padding: "0 12px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    height: "44px"
    padding: "0 12px"
  panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.2xl}"
    padding: "20px"
  badge:
    rounded: "{rounded.full}"
    height: "24px"
    padding: "0 10px"
    typography: "{typography.label}"
  tape-package:
    backgroundColor: "{colors.cyan-wash}"
    textColor: "{colors.cyan-wash-text}"
    rounded: "{rounded.full}"
    height: "44px"
    padding: "0 16px"
  tape-single:
    backgroundColor: "{colors.magenta-wash}"
    textColor: "{colors.magenta-wash-text}"
    rounded: "{rounded.full}"
    height: "44px"
    padding: "0 16px"
  tape-highlight:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.full}"
    height: "44px"
    padding: "0 16px"
  tape-done:
    backgroundColor: "{colors.surface-step}"
    textColor: "{colors.ink-secondary}"
    rounded: "{rounded.full}"
  package-segment:
    backgroundColor: "{colors.tape-cyan}"
    rounded: "{rounded.full}"
    height: "10px"
---

# Design System: Fisio

## Overview

**Creative North Star: "A fita de kinesio aplicada"**

O dia do fisio é lido como fitas aplicadas sobre um chão de consultório: faixas de ponta arredondada carregam horário, sessão e progresso do pacote. Todo o resto é chão cinza frio, superfície branca com fio de 1px e tinta grafite. A cor existe para dizer *que tipo de atendimento é este*, nunca para decorar a moldura.

O app é operado em pé, com uma mão, no celular entre pacientes e no iPad ao lado da maca. Por isso a hierarquia vem de contraste de tamanho (a hora do próximo atendimento em 56px mono contra rótulos de 13px), não de cor nem de sombra. Recusa o painel de cartões brancos verde-azulado de todo sistema de clínica e qualquer cara de spa ou bem-estar.

**Key Characteristics:**
- Moldura neutra; as cores da fita vivem só dentro de faixas, segmentos e gráficos.
- Uma família de texto (Atkinson Hyperlegible) e mono (Red Hat Mono) só para números.
- Plano: fio de 1px separa, sombra quase não existe.
- Faixas com raio total; painéis 16px; controles 10px.
- Alvos de toque de 44px ou mais em tudo que é operado.

## Colors

Chão frio, tinta grafite e duas fitas saturadas (ciano e magenta) mais uma preta, contidas nas faixas.

### Primary
- **Tinta grafite** (#17191C): todo texto forte, o botão primário, a fita preta de destaque. É a cor de ação do app.
- **Fita ciano** (#0A92CD, `--tape`): segmentos de pacote, linha dos gráficos, aba ativa, ícone ativo da navegação, anel de foco, cursor de texto. Para texto ciano use **Ciano de texto** (#096995, `--primary`), que passa AA; links usam este.
- **Lavado ciano** (#E0F2FB com texto #054E71): faixa de sessão de pacote.

### Secondary
- **Fita magenta** (#D62E6C, `--tape-2`): a linha do agora na régua e na grade. **Magenta** (#C52660, `--accent`) é a versão com texto branco; o rótulo da hora do agora usa este.
- **Lavado magenta** (#FBE9F0 com texto #8C1742): faixa de sessão avulsa e, pelo token `warning`, o aviso de cobrança em atraso. Aviso é magenta, não âmbar.

### Neutral
- **Chão** (#F2F4F5): fundo da página.
- **Superfície** (#FFFFFF): painéis, inputs, barra inferior.
- **Degrau** (#EAECEE, `--muted`): rail/sidebar, hover de linha, faixa concluída.
- **Tinta secundária** (#5A6168): texto de apoio, rótulos, navegação inativa.
- **Tinta sutil** (#666C71, `--subtle`): régua de horas, placeholders, contadores, chevrons. Contraste 5,4:1 no branco e 4,9:1 no fundo (AA).
- **Fio** (tinta a 9%, `--border`) e **fio de input** (tinta a 16%, `--input`).

Semânticos abafados: sucesso #197151 sobre #E6F4EF; erro #BC2924 sobre #FDEDED (falta, erro de formulário).

### Named Rules
**The Tape-Only Color Rule.** Ciano, magenta e preto saturados aparecem só dentro de faixas, segmentos de pacote, linhas do agora e gráficos. Botões, cabeçalhos, navegação e painéis ficam neutros com tinta; a única cor de fita na moldura é o ícone ativo da navegação e a aba ativa (ciano).

**The One Tape Per Meaning Rule.** Ciano = pacote/agendada, magenta = agora, avulsa ou atenção, preto = paciente com 65 anos ou mais. Não troque o significado de uma fita por estética.

## Typography

**Texto:** Atkinson Hyperlegible (400/700), feita para leitura de relance à distância de braço. **Números:** Red Hat Mono (400/500), tabular, pela classe `.figure`. Corpo base 15px.

### Hierarchy
- **Hora do próximo** (Mono 500, 56px, lh 1, -0.03em): só a hora do próximo atendimento em Hoje.
- **Número de destaque** (Mono 500, 40px): último valor de um gráfico (EVA na ficha).
- **Headline** (700, 28px, lh 1.25): nome do paciente na ficha.
- **Title** (700, 24px): nome do próximo paciente em Hoje.
- **Seção** (700, 15px): títulos de painel ("Dia", "Pendências", "Dor").
- **Body** (400, 15px): texto corrido, nome nas faixas, navegação ≥768px.
- **Label** (400, 13px): rótulos de campo, legendas, metadados, conteúdo dos badges.
- **Figure** (Mono 400, 13–18px): horas, contagens, dinheiro, CPF, "3/10".

**The Mono Is For Numbers Rule.** Red Hat Mono só envolve números (hora, contagem, valor, medida). Palavras ao lado ficam em Atkinson, mesmo no mesmo span visual.

**The No Kicker Rule.** Nada de rótulo em caixa alta com tracking acima de títulos. Títulos de seção são 15px negrito em caixa normal.

## Layout

Mobile first. Página com `max-width` 1152px, margem 16px no celular e 32px a partir de 768px; topo 20/32px; fundo 112px no celular para a barra inferior. Pilhas verticais de 24px entre painéis em Hoje, 20px na ficha.

- **Shell:** barra inferior fixa com cinco destinos abaixo de 768px (56px de altura, ícone sobre rótulo de 12px, respeita `safe-area-inset-bottom`); rail de ícones de 72px no degrau cinza entre 768 e 1023px (rótulos só para leitor de tela); sidebar de 224px com marca e rótulos a partir de 1024px.
- **Hoje ≥1024px:** duas colunas (1.35fr / 1fr): próximo + régua do dia à esquerda, atraso + Pendências + mês à direita.
- **Grade da agenda:** 64px por hora, coluna de hora de 48px, colunas de dia com mínimo de 80px na semana; rola na horizontal.
- **Ritmo:** 4px entre segmentos de fita, 8px entre botões, 16px de padding de linha, 20/24px dentro de painéis.

## Elevation & Depth

Plano. Separação por fio de 1px e por degrau tonal (chão → superfície → degrau). Sombra só onde algo flutua ou marca estado.

**Shadow Vocabulary**
- `shadow-1` (`0 1px 2px hsl(216 9% 10% / 0.05)`): item ativo da navegação no rail/sidebar.
- `shadow-3` (`0 8px 24px … / 0.10, 0 2px 6px … / 0.05`): botão de salvar fixo da avaliação longa.
- `shadow-pop` (`0 12px 32px … / 0.14`): camadas sobrepostas.

**The Hairline Not Shadow Rule.** Painéis nunca ganham sombra; se precisa separar, é fio de 1px ou degrau de cinza.

## Shapes

Três raios com papéis fixos: **painéis 16px** (`rounded-2xl`: cartões, grade da agenda, listas, Pendências), **controles 10px** (`rounded-lg`: botões, inputs, selects, mensagens de formulário), **faixas com raio total** (faixas do dia, badges, segmentos de pacote, legenda dos gráficos). Blocos da grade da agenda, que têm altura proporcional à duração, usam 14px para não virar pílula deformada. Estados vazios usam borda tracejada em painel de 16px.

## Components

### Botões
Tinta primeiro, cor de fita fora. Altura 44px (`default`), 36px (`sm`), 48px (`lg`), ícone 44 ou 36px; ícones lucide de 18px, traço 1.75.
- **Primário** tinta com texto branco; hover tinta a 85%. Uma ação primária por painel ("Abrir sessão").
- **Outline** superfície branca com fio de input; hover degrau. Ação par ("WhatsApp" no próximo).
- **Ghost** tinta secundária; hover degrau e tinta. Ações de cabeçalho de painel.
- **Accent** (magenta) e **Destructive** existem; destrutivo fica isolado, nunca ao lado do primário.
- Estados: `active` escala 0.98; foco anel ciano de 2px com offset 2px; desabilitado 50%; `loading` mostra spinner e bloqueia.

### Inputs e formulários
Input, textarea e select nativo: 44px (textarea min 88px), superfície branca, fio de input, raio 10px, texto 16px (evita zoom no iOS). Hover fio a 25%; foco borda ciano + halo ciano a 25%; inválido borda vermelha; placeholder em tinta sutil. Rótulo 13–14px em tinta secundária, 6px acima; dica 13px. Retorno da action em caixa de 10px: erro no lavado vermelho (`role=alert`), sucesso no lavado verde (`role=status`).

### Painéis
Superfície branca, fio de 1px, raio 16px, padding 20px (24px ≥768px no painel principal). Título de seção 15px negrito. Sem sombra.

### Badges
Pílula de 24px, texto 13px, fundo lavado com texto na cor (primary, accent, success, warning, destructive, secondary) ou tinta sólida. Rótulo de estado, nunca botão.

### Navegação
Destinos com ícone de 18px e rótulo. Inativo em tinta secundária; ativo em tinta com ícone ciano e, ≥768px, pastilha branca com `shadow-1`. Abas da ficha: sublinhado de 2px ciano e negrito no ativo, 44px de altura, rolagem horizontal no celular.

### Linhas de lista
Pendências e Pacientes: linhas de no mínimo 48px, nome em cima e detalhe 13px embaixo, chevron sutil à direita, hover degrau. Pendências é uma lista só: cada linha diz o tipo (ícone), o paciente e quando. Na lista de pacientes, o pacote aparece como fita de segmentos com a contagem mono ao lado.

### Signature: a fita
- **Faixa do dia** (`DayTape`): hora mono de 52px na margem, faixa de raio total com 44px de altura, nome à esquerda, "3/10" mono ou o estado à direita, check de confirmada. Hover escurece 3%.
- **Tons** (`tapeTone` via `toneFor`): pacote = lavado ciano; avulsa = lavado magenta; destaque = tinta sólida (paciente com 65+ anos, `HIGHLIGHT_AGE`); concluída = degrau; falta = lavado vermelho; cancelada = transparente, riscada, com fio. Estado (concluída, falta, cancelada) vence idade, que vence tipo.
- **Linha do agora**: 2px magenta com ponto de 8px e a hora em magenta na margem, inserida entre a última passada e a próxima.
- **Bloco da grade** (`TimeGrid`): mesmos tons, raio 14px, hora mono + nome negrito + "Sessão n de m" quando cabe; coluna estreita mostra só o primeiro nome.
- **Fita do pacote** (`PackageTape`): segmentos de 10px com 4px de gap; feitas em ciano, agendadas ciano a 35%, livres tinta a 8%, a sessão atual com contorno de 2px em tinta. Acima de 30 sessões vira barra contínua. A contagem ao lado é sempre a verdade (feitas, agendadas, restantes), não estimativa.
- **Marca** (`TapeMark`): três faixas em SVG (ciano, magenta, preto). Única marca do app.

### Gráficos
SVG próprio. Série principal em fita ciano 3px com área ciano a 8%, ponto final cheio; grade em tinta a 8%; eixos em mono 11px sutil. Série comparativa em tinta a 20%. Legenda com pílulas de 10×20px. Sempre `role=img` com descrição textual dos pontos.

## Do's and Don'ts

### Do:
- **Do** manter a moldura em chão #F2F4F5, superfície branca, fio de 1px e tinta #17191C.
- **Do** usar tinta grafite para o botão primário e ciano #096995 para links.
- **Do** escolher o tom da faixa por `toneFor`; preto para pacientes com 65+ anos.
- **Do** envolver todo número de hora, contagem e valor em `.figure` (Red Hat Mono tabular).
- **Do** garantir 44px em todo alvo operável (botões, faixas, abas, slots da grade); 48px em linhas de lista.
- **Do** mostrar contagens honestas do pacote (feitas, agendadas, restantes).
- **Do** pôr o WhatsApp como ícone ao lado do telefone; como botão só no painel do próximo.
- **Do** transicionar só cor, borda, filtro e transform, em 150ms com `cubic-bezier(0.2,0.8,0.2,1)`; tudo cai a zero com `prefers-reduced-motion`.
- **Do** manter o foco visível: anel ciano de 2px com offset 2px; inputs com borda e halo ciano.

### Don't:
- **Don't** pintar botões, cabeçalhos, painéis ou ícones soltos com ciano ou magenta saturados.
- **Don't** usar âmbar ou amarelo para aviso; atenção é magenta.
- **Don't** pôr sombra em painéis nem trocar o fio por elevação.
- **Don't** usar mono em palavras, nem Atkinson em peso 500 (a fonte só carrega 400 e 700).
- **Don't** usar rótulos em caixa alta com tracking como kicker de seção.
- **Don't** dividir pendências em várias listas; é uma lista só.
- **Don't** usar imagens raster ou ilustração de bem-estar; a marca é a fita em SVG.
