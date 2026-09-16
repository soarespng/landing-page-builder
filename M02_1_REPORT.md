# M02.1 — Polish visual, responsividade e consistência

## 1. Resultado

`M02_1_PASS`

Caso principal: **M. Mourão Advocacia**. Validações adicionais: lead sem telefone e lead com Street View rejeitado.

## 2. P0 corrigidos

1. Navbar Burgundy: links receberam estrutura e largura próprias; palavras não quebram em 390 ou 820.
2. Grids incompatíveis: processo Erica com quatro itens usa 4×1 no desktop, 2×2 no tablet e timeline vertical no mobile.
3. Espaçamento: selector/processo Erica, localização Jonatas, CTAs e footers foram compactados por conteúdo.
4. Alinhamento: navbar, hero, seções, CTA e footer usam outer gutter, content edge e editorial inset reconhecíveis.
5. Legibilidade mobile: body e conteúdo secundário relevante foram elevados para medidas confortáveis.
6. Menu Jonatas: painel branco foi substituído por overlay editorial dark green, com índices, divisores, localização e CTA real.
7. Localização Jonatas: versão sem mapa passou a composição compacta e content-led.

## 3. Erica

### Hero

Headline balanceada, medida mais ampla, retrato reposicionado e rating transformado em prova compacta.

### Problem Selector

Altura reduzida, header/conteúdo aproximados, opções mais retas e detail panel menos inflado.

### Process

Quatro passos sem órfão: 4 colunas em 1440, 2×2 em 820 e vertical em 390. Gaps mobile reduzidos.

### CTA

Headline final reduzida em relação ao hero; composição headline/localização preservada.

### Navbar

Overlay reorganizado com logo, close claro, links inteiros, índices, cidade, telefone e CTA disponível.

### Mobile

PASS. Opções legíveis, setas com área própria, menu rolável e CTA dentro da safe area.

### Tablet

PASS. Hero, menu e processo recebem composição intermediária própria.

### Desktop

PASS. Hero equilibrado, selector mais curto e processo em linha única.

### Footer

Compactado e alinhado ao outer gutter, sem colunas vazias.

## 4. Jonatas

### Hero

Full-image preservado; crop prioriza rosto e expressão. Overlay lateral ganhou contraste progressivo sem apagar a fotografia.

### About

Composição preservada; medida textual e alinhamento refinados.

### Services strip

Padding, títulos e ícones ampliados discretamente, mantendo tratamento flat/editorial.

### Accordion

Composição preservada; distância entre texto e mini-itens reduzida e texto secundário tornado mais legível.

### Process

Estrutura dark preservada; gaps e body mobile recalibrados.

### Location

Versão sem mapa agora é compacta, em duas zonas no desktop/tablet e fluxo curto no mobile.

### CTA

Statement serif/ocre preservado; seção e ações levemente compactadas.

### Navbar

Fullscreen dark green com identidade própria, índices, divisores, cidade, CTA e scroll interno.

### Mobile

PASS. Body relevante entre 14–15px equivalentes, ações ≥44px e hero com conteúdo controlado.

### Tablet

PASS. About, menu, process e localização possuem tratamento intermediário.

### Desktop

PASS. Contraste e crop revisados; composição editorial preservada.

### Footer

Compactado, eixos corrigidos e linguagem editorial mantida.

## 5. Letícia

### Hero

Estrutura preservada; headline levemente reduzida e medidas mantidas controladas.

### Metadata

Quatro colunas em desktop; 2×2 em mobile/tablet quando necessário, com divisores consistentes.

### Mint section

Note centralizada verticalmente e relação entre label/headline/inset preservada.

### Services

Tratamento flat mantido; hover move a seta e reforça contraste sem criar cards.

### Process

Composição preservada; body mobile ampliado e gaps regularizados.

### FAQ

Eixos heading/accordion mantidos e tablet recebeu grid intermediário.

### Location

Composição compacta preservada como referência conceitual.

### CTA

Peso e touch target mantidos; relação com footer refinada.

### Navbar

Fullscreen preservado, com largura integral, scroll interno, touch areas e safe-area inferior.

### Mobile

PASS. Body, descrições de serviço/processo e informações do footer ampliados.

### Tablet

PASS. Metadata 2×2 e FAQ intermediário validados.

### Desktop

PASS. Hero, metadata e eixos de seção permanecem equilibrados.

### Footer

Compactado aproximadamente 10–15%, preservando grid e identidade.

## 6. Arquivos alterados

| Arquivo | Motivo |
|---|---|
| `src/components/ApprovedDynamicSite.tsx` | Menu Erica estruturado e processo com suporte explícito a quatro passos reais |
| `src/components/library/jonatas/JonatasComponents.tsx` | Menu fullscreen editorial com índices, dados reais e CTA |
| `src/styles/approved-mix.css` | Polish responsivo, eixos, spacing, grids, crops, typography, menus, localização, CTAs e footers |
| `scripts/capture-m02-real.mjs` | Seleção reproduzível do lead M. Mourão e captura sem ferramentas do preview |
| `M02_1_REPORT.md` | Consolidação da revisão visual e técnica |

## 7. Before / After

- Before: `exports/m02-1/before/m-mourao/{erica,jonatas,leticia}/`
- After: `exports/m02-1/after/m-mourao/{erica,jonatas,leticia}/`
- Fallbacks: `exports/m02-1/validation/{no-phone,streetview}/`

Cada conjunto principal possui páginas completas em 390, 820 e 1440 e menus abertos em 390 e 820.

## 8. Menus

| Family | Mobile 390 | Tablet 820 |
|---|---|---|
| Erica | PASS | PASS |
| Jonatas | PASS | PASS |
| Letícia | PASS | PASS |

## 9. Responsive

| Family | 390 | 820 | 1440 |
|---|---|---|---|
| Erica | PASS | PASS | PASS |
| Jonatas | PASS | PASS | PASS |
| Letícia | PASS | PASS | PASS |

## 10. Technical

```text
TypeScript: PASS
Build: PASS
Tests: PASS
Console: PASS (0 errors)
Overflow 390: PASS (0px)
Overflow 820: PASS (0px)
Overflow 1440: PASS (0px)
Broken images: PASS (0)
```

## 11. Visual score

| Critério | Erica | Jonatas | Letícia |
|---|---:|---:|---:|
| Composition | 8.7 | 8.8 | 9.1 |
| Spacing | 8.6 | 8.8 | 8.9 |
| Alignment | 8.7 | 8.8 | 9.0 |
| Typography | 8.7 | 9.0 | 8.9 |
| Hierarchy | 8.8 | 9.0 | 9.1 |
| Mobile | 8.6 | 8.7 | 8.9 |
| Tablet | 8.6 | 8.8 | 8.9 |
| Desktop | 8.8 | 8.9 | 9.1 |
| Navbar | 8.9 | 9.0 | 9.1 |
| Footer | 8.5 | 8.7 | 8.9 |
| Identity | 9.0 | 9.2 | 9.2 |

Nenhuma nota ficou abaixo de 8. As três famílias permanecem visualmente distintas.

## 12. Problemas restantes

### BLOCKING

Nenhum conhecido.

### MINOR POLISH

- Preferência final de crop Jonatas deve ser confirmada na revisão humana, pois fotos verticais em hero panorâmico sempre exigem uma escolha editorial.
- Confirmar se a densidade compacta do footer Erica é a preferência comercial final.

### M03 CANDIDATE

- Qualquer generalização automática de crop por detecção facial.
- Qualquer regra automática de composição por contagem fora dos casos atuais.

Nenhum desses itens foi iniciado.

## 13. Recomendação final

`READY_FOR_HUMAN_REVIEW`
