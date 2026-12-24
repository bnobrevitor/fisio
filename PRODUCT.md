# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Um fisioterapeuta autônomo, dono da própria clínica e único usuário do app. Usa principalmente o celular entre um atendimento e outro (quem é o próximo, marcar realizada ou falta, cobrar, mandar lembrete) e o iPad durante a sessão, ao lado da maca (avaliar, goniometria, escalas, evolução SOAP). O computador é secundário.

## Product Purpose
Prontuário clínico e gestão da clínica num só lugar: agenda, avaliação por modelo, escalas validadas com MCID, evolução SOAP com histórico de versões, documentos, exercícios para casa e financeiro de pacotes e parcelas. Sucesso é o fisio deixar a planilha e o papel e registrar tudo no app sem atrasar o atendimento.

## Positioning
Feito para fisioterapia de verdade e não para consultório genérico: goniometria com % do normal, testes especiais por região, mapa corporal da dor, escalas com escore e MCID calculados, relatório que se escreve a partir do prontuário. Segue a Resolução COFFITO 414/2012.

## Operating Context
Clínica pequena, atendimento particular, pacotes de sessões pagos à vista ou em parcelas. Lembretes e envio de exercícios por WhatsApp (links wa.me). Documentos impressos com nome e CREFITO. Uso em pé, com uma mão, entre pacientes.

## Capabilities and Constraints
- Uma clínica, um login. Sem convênio por ora; neuro fora do escopo.
- Dados de saúde sob LGPD: nada de paciente em URL além de ids, nem em logs.
- Next 14 + Tailwind + Prisma; telas para celular e iPad primeiro.
- Termos do domínio: avaliação inicial, reavaliação, alta, evolução, conduta, EVA, MCID, pacote, avulsa, falta cobrada.

## Brand Commitments
Nome do produto: Fisio (provisório). Sem logo nem cores de marca definidas.

## Evidence on Hand
Só dados de demonstração do seed (pacientes fictícios). Não há depoimentos, clientes ou números reais; não inventar.

## Product Principles
- O atendimento vem primeiro: cada tela responde "o que faço agora" em um olhar.
- Registro clínico rápido e completo, com o raciocínio do fisio visível (antes e depois, MCID, objetivos).
- Nada se perde: versões, arquivamento, histórico.
- Clínico e humano ao mesmo tempo; nunca com cara de spa ou estética.

## Accessibility & Inclusion
Uso com uma mão no celular e de relance no iPad: alvos de toque de 44px, contraste AA, texto legível à distância de braço.
