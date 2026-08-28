# M02-A — Frontend Stabilization

## Status

`READY_FOR_HUMAN_REVIEW`

Este status não equivale a aprovação visual final. A revisão humana continua sendo o gate.

## Bugs visuais encontrados e corrigidos

| Família | Viewport | Componente | Problema | Severidade | Correção |
|---|---:|---|---|---|---|
| Todas | 390–1440 | Sections | Contrato genérico de slot tinha especificidade maior e aplicava até 172.8px de padding | P0 | Seletor genérico rebaixado com `:where()` e espaçamento devolvido às famílias |
| Jonatas | 1440 | Hero | Headline presa a medida estreita e hero artificialmente alto | P0 | Hero content-led, medida ampliada e escala tipográfica recalibrada |
| Jonatas | 820 | About/Footer | Conteúdo concentrado à esquerda e footer alto | P1 | Grid tablet específico e footer compactado |
| Jonatas | 390–1440 | Location/CTA | Espaço excessivo e CTA final superdimensionado | P0 | Localização text-led compacta; CTA com padding e wrapping proporcionais |
| Erica | 390–1440 | Hero | Hero quase vazio e headline muito vertical | P0 | Altura por conteúdo, largura e escala corrigidas por breakpoint |
| Erica | 390–1440 | Process | Quatro passos geravam composição longa/quebrada | P1 | Três passos de referência, 3 colunas desktop, 2 tablet e timeline mobile |
| Erica | 390–1440 | Contact | Endereço parecia card passivo | P1 | Card achatado e transformado em ação real do Google Maps |
| Letícia | 390–1440 | Hero | Altura fixa e largura desperdiçada sem imagem | P0 | Hero content-led e medida de headline ampliada |
| Letícia | 390–1440 | Location | Embed instável criava bloco vazio/escuro | P0 | Composição compacta com endereço, Maps e WhatsApp |
| Letícia | 390–1440 | FAQ | Padding duplicado e densidade baixa | P1 | Espaçamento corrigido; touch target e wrapping preservados |
| Todas | dados reais | Images | Street View ruim entrava como mídia disponível | P0 | Fallback text-led existente mantido; Street View rejeitado |

## Bugs funcionais encontrados e corrigidos

| Família | Viewport | Ação | Problema | Resultado |
|---|---:|---|---|---|
| Jonatas | 390/820 | Menu | Sem Escape, body lock ou restauração de foco | PASS após correção |
| Erica | 390/820 | Menu | Logo do overlay não fechava o menu | PASS após correção |
| Letícia | 390/820 | Menu | Logo não fechava e painel fechado interceptava cliques | PASS após correção |
| Letícia | 390/820/1440 | FAQ | Clique podia ser bloqueado pelo menu fechado | PASS após correção |
| Erica/Letícia | todos | Location | Endereço não era uma ação consistente | PASS após correção |

## Matriz de inspeção visual final

| Componente | Jonatas | Erica | Letícia |
|---|---|---|---|
| Navbar | PASS | PASS | PASS |
| Hero | PASS | PASS | PASS |
| About/Context | PASS | NOT_RENDERED no fixture; coberto por estrutura da família | PASS |
| Practice Areas | PASS com lead real | PASS com lead real | PASS com lead real |
| Process | PASS | PASS | PASS |
| Reputation | PASS com lead real | PASS com lead real | PASS com lead real |
| FAQ | PASS quando renderizado | NOT_RENDERED | PASS |
| Location | PASS | PASS | PASS |
| CTA | PASS | PASS | PASS |
| Footer | PASS | PASS | PASS |

## Navbar por viewport

| Família | 390 | 820 | 1440 |
|---|---|---|---|
| Jonatas | PASS | PASS | PASS |
| Erica | PASS | PASS | PASS |
| Letícia | PASS | PASS | PASS |

Em 390 e 820 foram testados clique, Escape, fechamento por link, restauração do body e ausência de interceptação após fechar.

## Hero, Process, FAQ, Location, CTA e Footer

- Hero: PASS nas três famílias e nos três viewports; sem altura fixa no fallback sem mídia.
- Process: PASS; Jonatas usa lista editorial, Erica usa 3/2/1 colunas e Letícia usa timeline responsiva.
- FAQ: PASS na Letícia em clique abrir/fechar nos três viewports; Jonatas passa quando a seção é selecionada; Erica não possui FAQ nesta composição.
- Location: PASS; endereço curto fica compacto e endereço completo recebe ações. Embeds instáveis foram removidos.
- CTA: PASS; links originais preservados, áreas de toque mínimas de 44–46px.
- Footer: PASS; grids proporcionais e stack mobile próprio.

## Leads reais testados

| Perfil | Lead | Motivo |
|---|---|---|
| Rico | Advogado Josué Louzeiro | Telefone, endereço, site, horários, foto, rating 4.9 e 51 avaliações |
| Médio | Brenda Ortiz Advogada 24h em São Paulo | Conteúdo completo, mas reputação curta (4 avaliações) e imagem vertical |
| Ausência crítica | Fernandes & Augusto Advocacia | Sem telefone; valida CTA alternativo e fallback funcional |
| Mídia ruim | RINA Advogados | Street View; valida rejeição da mídia e hero text-led |

Os quatro perfis foram renderizados nas três famílias em 390, 820 e 1440 (36 capturas), sem console error, imagem quebrada, link vazio ou overflow.

## Mobile function test

| Action | Jonatas | Erica | Letícia |
|---|---|---|---|
| Navbar menu | PASS | PASS | PASS |
| Escape | PASS | PASS | PASS |
| Navbar links | PASS | PASS | PASS |
| CTA hero | PASS | PASS | PASS |
| Secondary action | PASS | N/A | PASS |
| Accordion | PASS quando renderizado | N/A | PASS |
| Location action | PASS | PASS | PASS |
| Final CTA | PASS | PASS | PASS |
| Footer links | PASS | PASS | PASS |

Relatório automatizado: `exports/m02-a/functional-report.json`.

## Responsive QA

| Família | 390 | 820 | 1440 |
|---|---|---|---|
| Jonatas | PASS | PASS | PASS |
| Erica | PASS | PASS | PASS |
| Letícia | PASS | PASS | PASS |

## Technical QA

| Verificação | Resultado |
|---|---|
| TypeScript | PASS |
| Build | PASS |
| Tests | PASS |
| Console | PASS |
| Overflow 390 | PASS (0px) |
| Overflow 820 | PASS (0px) |
| Overflow 1440 | PASS (0px) |

## Before / After

- Before: `exports/m02-a/before/{jonatas,erica,leticia}/{mobile-390x844,tablet-820x1180,desktop-1440x1000}.png`
- After: `exports/m02-a/after/{jonatas,erica,leticia}/{mobile-390x844,tablet-820x1180,desktop-1440x1000}.png`
- Dados reais: `exports/m02-a/real/{rich,medium,no-phone,streetview}/{jonatas,erica,leticia}/...`

## Arquivos alterados

| Arquivo | Motivo |
|---|---|
| `src/styles/approved-mix.css` | Estabilização responsiva, spacing, largura, tipografia, localização e estados interativos |
| `src/components/ApprovedDynamicSite.tsx` | Menus, ações de localização, fallback de mapa e processo Erica |
| `src/components/library/jonatas/JonatasComponents.tsx` | Menu acessível e wrapping natural do CTA final |
| `scripts/qa-m02-a.mjs` | QA funcional e responsivo com cliques reais |
| `package.json` | Comando `qa:m02-a` |

## Problemas restantes

### Blocking

Nenhum conhecido.

### Visual polish

- Avaliar em revisão humana a preferência de crop das fotos reais em cada família.
- Confirmar se a densidade editorial de Jonatas em 390 está alinhada à preferência da direção de arte.
- Revisar microcopy longa de nomes empresariais reais; o truncamento da navbar é intencional.

### M02-B

- CompositionPool e recipes adicionais.
- Variantes de hero/practice/process.
- Resolver sofisticado de qualidade de imagem.
- Visual anchors e controle de repetição.

## Recomendação

`READY_FOR_HUMAN_REVIEW`
