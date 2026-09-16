# Studio — auditoria de arquitetura

## Fluxo atual

`App.tsx` seleciona o `SiteBuilder`. O editor importa JSON por `importGooglePlacesJson`, converte cada registro em `LegalLead`, gera `SiteContent` por `editorialContentFor` e cria um `BuilderDocument`. O estado vive localmente em `SiteBuilder` e é serializado no `localStorage`. O iframe e a nova aba leem esse snapshot e renderizam `MixedApprovedSite`, que escolhe componentes das três famílias. O Catálogo usa páginas fixas independentes. A exportação usa um segundo renderer em `static-export.ts`.

## Pontos saudáveis a preservar

- Catálogo separado do Studio.
- Famílias e tokens existentes.
- Registry central de componentes.
- Documento versionado e migração retrocompatível.
- Viewports reais de 390, 820 e 1440 px em iframe.
- Testes sem framework pesado e QA por Playwright.
- Overrides manuais de conteúdo e composição já persistidos.

## Problemas encontrados

- `LegalLead` é simultaneamente adapter do crawler, modelo interno e contrato de apresentação.
- O normalizador atual cobre poucos campos do crawler e substitui nome ausente por texto publicável.
- CTA e WhatsApp são construídos mesmo sem telefone válido.
- Seções são selecionadas pela família; disponibilidade não decide presença.
- Jonatas reserva mapa mesmo sem coordenadas; alguns componentes criam ações `#`.
- Retratos e imagens demonstrativas existem como fallback do componente.
- Reviews, tags e textos institucionais ainda possuem trechos hardcoded.
- Registry declara `requiredData`, mas isso não participa da resolução.
- Não existe `StudioPagePlan`, fitness, motivos, skipped sections ou inspector.
- Copy é única antes da família e possui poucas restrições editoriais.
- Regras de ritmo/superfície existem, mas não recebem histórico semântico completo.
- `overflow-wrap:anywhere` também alcança headings.
- CSS das famílias contém alturas grandes para heróis e mapas originalmente demonstrativos.
- Preview real está correto, mas export usa HTML/CSS paralelo e não é visualmente fiel.
- Não há Error Boundary dedicado ao Studio/preview.
- QA atual mede overflow/console/altura, mas não links vazios, mídia quebrada, IDs ou headings longos.

## Direção da refatoração

Um core independente de vertical normaliza o crawler. Adapters `legal` e `generic` derivam conteúdo. Availability, trust, CTA e mídia alimentam um plano explícito. O plano seleciona componentes do Catálogo por capabilities, registra motivos/fallbacks e então produz o documento compatível já usado pelo renderer. O editor continua aplicando overrides depois da geração automática.
