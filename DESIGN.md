# Contexto visual e regras de composição

Este documento registra o estado existente e os critérios do usuário. Não aprova uma nova identidade visual e não escolhe uma paleta universal para os clientes.

## Implementação atual

`src/data/visual-identities.ts` define `warm-burgundy`, `editorial-forest` e `navy-mint`. Os componentes em `src/components/library/` ainda reutilizam as famílias Erica, Jonatas e Leticia. `src/puck/config.ts` reúne 24 registros. Inspecionar implementação e renderização antes de misturá-los; nomes distintos não provam compatibilidade.

## Critérios para próximas propostas

- Criar diferenças de estrutura de abertura, distribuição de imagem, tipografia, sequência narrativa, proporção e ritmo. Avaliar também em tons de cinza.
- Escolher cor e produzir imagens próprias a partir do ramo, briefing e conceito visual. Fotos de Google Maps, Street View e avatares de reviews não entram nos pilotos. A qualidade dessas fotos não condiciona o design.
- Compor imagens editoriais, detalhes, ambientes ilustrativos e grafismos de acordo com o conceito; não representar uma pessoa ou ambiente gerado como sendo o profissional ou o escritório real. Uma composição tipográfica é uma escolha visual possível, não um remendo obrigatório por falta de foto.
- Ao produzir imagens raster, usar imagegen com composição, iluminação, paleta e enquadramento desktop/mobile definidos. Reutilizar tratamentos quando coerentes, mantendo variedade nas cenas e composições entre clientes. Formas orgânicas e assimetrias são recursos possíveis, não acabamento obrigatório.
- Dar a cada seção função e conteúdo suficientes. Evitar páginas preenchidas por frases intercambiáveis e grades idênticas de cards.
- Priorizar legibilidade, contato claro e leitura mobile. Movimento deve apoiar a interação e respeitar redução de movimento.
- Registrar direção por cliente em `clients/<id>/direcao.md`, incluindo referências comentadas, composição desktop/mobile, mídia, limites e o que a diferencia dos pilotos recentes.
- Comparar propostas antes de multiplicar variantes. Nenhuma skill dispensa conferir o resultado visual.

O Studio precisa de consistência operacional; os sites precisam de identidade por cliente. Não aplicar uma direção de landing page ao editor sem avaliar sua função.

## Ampliação implementada em 16/09/2026

O Puck inclui `creative-layouts` com três aberturas de contrato comum: editorial assimétrica, faixa panorâmica e texto com coluna lateral. Lista editorial aberta e colunas narrativas permitem ritmos de conteúdo diferentes. Esses componentes usam tokens `--mix-*`, CSS próprio e fontes locais Cormorant Garamond/Manrope. A tipografia literária ou urbana é uma decisão por piloto, não uma identidade universal.

O Studio abre/importa pilotos completos, alterna projetos salvos e oferece troca reversível entre as novas aberturas. Os componentes históricos permanecem disponíveis; a compatibilidade arbitrária entre famílias não está concluída. Evidências atuais: `docs/QUATRO_ETAPAS_IMPLEMENTADAS.md`.
