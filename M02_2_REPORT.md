# M02.2 — Relatório final

## 1. Resultado

`M02_2_PASS`

## 2. Sistema de container

- Gutter mobile (390px): `20px`.
- Gutter tablet (820px): `32px`.
- Gutter desktop (1440px): `clamp(48px, 4.5vw, 64px)`.
- Container principal: `82rem` (1312px), centralizado.
- Container editorial: `76rem` (1216px), centralizado.
- Eixos: `site-edge` para hero/nav/footer e `site-content-edge` para conteúdo editorial.
- Seções full-bleed mantêm o fundo até a borda, com conteúdo protegido pelo eixo interno.

## 3. Componentes fora do grid encontrados

| Family | Component | Viewport | Problem | Fix |
|---|---|---:|---|---|
| Erica | Hero/nav/footer | 390/820/1440 | Eixos derivados de larguras e paddings diferentes | Unificados no `site-edge` |
| Erica | Problem selector | 390/820/1440 | Header, lista e detalhe usavam offsets independentes | Pai normalizado no `site-content-edge` |
| Erica | Process/CTA | 390/820 | Superfícies full-bleed com inset inconsistente | Fundo preservado e conteúdo protegido pelo gutter global |
| Jonatas | Header/inner shells | 390/820/1440 | Shells alternavam entre 76, 80 e 86rem | Todos resolvidos no container principal ou editorial explícito |
| Jonatas | Cases/process/location | 390/820/1440 | Seções vizinhas começavam em eixos diferentes | Inner shells centralizados e gutters compartilhados |
| Letícia | Hero/trust strip | 390/820/1440 | Texto e metadata não compartilhavam a mesma borda | Ambos ligados ao `site-edge` |
| Letícia | Mint/services/process/FAQ | 390/820/1440 | Full-bleed correto, mas conteúdo tinha paddings locais divergentes | Conteúdo ligado ao `site-content-edge` |
| Letícia | Footer | 390/820/1440 | Grid final não seguia o eixo do header | Footer ligado ao `site-edge` |

## 4. Erica

- Hero, navbar e footer agora compartilham o eixo externo.
- Problem selector usa um único container editorial para heading, introdução, opções e detalhe.
- Process burgundy permanece full-bleed, com timeline protegida pelo gutter.
- CTA final usa o mesmo eixo editorial e mantém localização alinhada.
- Mobile preserva 20px em textos, botões, opções, timeline e footer.
- Tablet usa 32px e mantém o process em 2 × 2.
- Desktop mantém grid de quatro passos sem item órfão.

## 5. Jonatas

- Header, about e footer foram normalizados no container principal.
- Hero overlay usa safe gutter no texto sem alterar a composição full-image.
- Service strip recebeu inner shell consistente.
- Accordion/cases usa reading container explícito e alinhamento comum entre heading e conteúdo.
- Process dark mantém fundo full-width e inner content protegido.
- Location compacta agora segue o mesmo eixo da página.
- Final CTA usa largura editorial centralizada.

## 6. Letícia

- Navbar, hero e metadata strip compartilham o eixo externo.
- Mint statement, services, process, FAQ e location usam o eixo editorial.
- Backgrounds mint/navy continuam full-bleed sem conteúdo encostado.
- FAQ mantém top alignment entre heading e accordion.
- CTA final e footer foram alinhados à gramática principal.
- Metadata mantém quatro colunas no desktop e 2 × 2 no mobile/tablet.

## 7. Spacing

- Criados três níveis responsivos de seção (`section-sm`, `section-md`, `section-lg`).
- Mobile: base de 52/64/80px.
- Tablet: base de 64/80/96px.
- Desktop: escalas fluidas até aproximadamente 92/112/136px.
- Gaps de split grids foram consolidados com `clamp`, e spacing vertical passou a ser controlado pela seção/pai.

## 8. Alignment

- Eliminada a dependência de offsets locais para estabelecer eixos principais.
- Nav, hero, seções editoriais, CTAs e footer têm relações previsíveis entre `site-edge` e `site-content-edge`.
- Backgrounds full-bleed foram separados conceitualmente dos inner containers.
- Headings, bodies e CTAs de cada composição partem do mesmo eixo.

## 9. Responsive

| Family | 390 | 820 | 1440 |
|---|---|---|---|
| Erica | PASS | PASS | PASS |
| Jonatas | PASS | PASS | PASS |
| Letícia | PASS | PASS | PASS |

## 10. Menus

| Family | 390 | 820 |
|---|---|---|
| Erica | PASS | PASS |
| Jonatas | PASS | PASS |
| Letícia | PASS | PASS |

Todos abriram dentro do viewport, fecharam com Escape, restauraram o scroll do body e mantiveram CTA/links visíveis.

## 11. Screenshots

- Before principal: `exports/m02-2/before/m-mourao/`
- Pass intermediário: `exports/m02-2/pass-1/m-mourao/`
- After principal: `exports/m02-2/after/m-mourao/`
- Relatório automatizado principal: `exports/m02-2/after/report.json`
- Matriz adicional de dados: `exports/m02-2/after/` (`rich`, `medium`, `no-phone`, `streetview`)

Cada família possui screenshots de 390, 820 e 1440px; mobile e tablet também possuem estado `navbar-open`.

## 12. Technical

- TypeScript: PASS (`tsc --noEmit`)
- Build: PASS (Vite, 1759 módulos)
- Tests: PASS (8 suítes)
- Console: 0 errors
- Overflow 390: 0
- Overflow 820: 0
- Overflow 1440: 0
- Broken images: 0
- Empty links: 0
- Navbar automated failures: 0

## 13. Problemas restantes

Nenhum problema bloqueante ou desalinhamento estrutural evidente foi encontrado nos screenshots finais. Ajustes futuros são apenas decisões de polish visual e não pertencem à fundação de layout desta rodada.

## 14. Recomendação

`READY_FOR_HUMAN_REVIEW`
