# Plano de Implementação — Sistema de Sites para Advocacia

## Objetivo do projeto

Construir um sistema especializado em advocacia capaz de produzir sites autorais, responsivos, ricos em conteúdo e personalizáveis por seção, sem herdar código ou decisões das versões anteriores.

## Princípios

- Projeto novo e tecnicamente independente.
- Um único nicho: advocacia.
- Qualidade visual validada antes de automação.
- Direção artística como recomendação, não bloqueio.
- Conteúdo separado de composição e aparência.
- Componentes próprios para tudo que define identidade.
- Primitivos acessíveis para interações básicas.
- Nenhum dado profissional, resultado ou credencial inventado.

## Fase 0 — Fundação

### Entregas

- Definir stack, estrutura de pastas e convenções.
- Configurar TypeScript, lint, formatação e testes.
- Configurar ambiente de desenvolvimento e build.
- Criar rotas isoladas para laboratório, sites e documentação.
- Registrar decisões técnicas em documentos curtos.

### Critério de aceite

- Projeto executa localmente, compila e possui uma página vazia de laboratório.

## Fase 1 — Estratégia e modelo de conteúdo

### Entregas

- Definir tipos de escritório e áreas jurídicas iniciais.
- Modelar dados confirmados do advogado ou escritório.
- Modelar público, tema jurídico, situações, objeções e objetivo de conversão.
- Criar schema para conteúdo educativo, institucional e comercial.
- Identificar origem e estado de confirmação de cada informação.
- Definir regras para conteúdo proibido, pendente ou publicável.
- Definir schema de entrada e modelo normalizado para dados importados.

### Critério de aceite

- Um briefing estruturado representa todo o conteúdo necessário sem depender do layout.

## Fase 1.1 — Importação JSON de leads

### Entregas

- Importar arquivo JSON com um registro ou uma lista de registros do Google Places.
- Validar formato, tipos conhecidos e campos opcionais sem exigir um export rígido.
- Filtrar registros jurídicos em datasets com diferentes nichos.
- Normalizar dados verificáveis e preservar o objeto original para auditoria.
- Mostrar lista de leads, alertas e completude antes da seleção.
- Permitir revisão e correção manual dos dados normalizados.
- Marcar reputação, imagens e inferências como não publicáveis por padrão.
- Gerar briefing inicial somente após confirmação do usuário.

### Critério de aceite

- O dataset de exemplo pode ser importado, os registros jurídicos podem ser selecionados e nenhum dado sensível ou não confirmado é publicado automaticamente.

## Fase 2 — Design system

### Entregas

- Criar tokens primitivos, semânticos e de componente.
- Definir escalas de tipografia, espaçamento, largura e movimento.
- Definir tratamento de imagens, máscaras e focal point.
- Implementar três direções iniciais:
  - editorial jurídico;
  - humano contemporâneo;
  - precisão institucional.
- Documentar como cada direção altera composição, copy, mídia e componentes.

### Critério de aceite

- Os mesmos blocos básicos assumem personalidades distintas sem uso de CSS específico por cliente.

## Fase 3 — Primeiro site excelente

### Entregas

- Escolher um perfil jurídico inicial e criar uma página completa manualmente.
- Produzir copy educativa com profundidade.
- Criar experiência completa em desktop, tablet e mobile.
- Implementar navegação, hero, conteúdo, processo, FAQ, contato e footer.
- Realizar revisão visual, editorial, responsiva e de acessibilidade.

### Critério de aceite

- O site pode ser publicado como trabalho autoral real, sem depender de editor ou geração automática.

## Fase 4 — Validação da variedade

### Entregas

- Criar mais dois sites jurídicos completos.
- Usar áreas, direções artísticas e estruturas diferentes.
- Evitar reutilização automática durante a exploração visual.
- Comparar os três projetos e identificar padrões realmente recorrentes.

### Critério de aceite

- Os três sites parecem projetos distintos, mas compartilham fundamentos consistentes.

## Fase 5 — Biblioteca de componentes

### Entregas

- Extrair componentes aprovados dos três sites.
- Implementar as oito estruturas de hero documentadas.
- Criar variantes prioritárias para áreas, conteúdo, processo, FAQ, contato e footer.
- Usar primitivos headless para accordion, tabs, dialog e menu.
- Criar catálogo visual com fixtures de conteúdo curto, médio e longo.
- Documentar variáveis, dependências de mídia e comportamento responsivo.

### Critério de aceite

- Toda variante funciona isoladamente nos três viewports e não depende de conteúdo fixo.

## Fase 6 — Motor de composição

### Entregas

- Modelar página como lista ordenada de seções.
- Separar tipo, variante, conteúdo, configurações e visibilidade.
- Criar regras de componentes recomendados, compatíveis e livres.
- Permitir trocar uma variante preservando o conteúdo.
- Validar ordem, ritmo, contraste, repetição e requisitos de mídia.
- Criar presets iniciais por direção artística e perfil jurídico.

### Critério de aceite

- É possível gerar composições coerentes e trocar individualmente qualquer seção sem quebrar o site.

## Fase 7 — Sistema de copy

### Entregas

- Criar estruturas editoriais por área jurídica.
- Gerar visão geral, situações, funcionamento, documentos, cuidados, prazos, FAQ e conteúdos relacionados.
- Ajustar voz e ritmo à direção artística.
- Implementar limites para promessas, resultados e aconselhamento específico.
- Detectar repetição, texto vazio, excesso de generalidade e afirmações não confirmadas.
- Manter revisão e edição humana antes da publicação.

### Critério de aceite

- Um briefing produz uma página informativa completa, específica e sem dados profissionais inventados.

## Fase 8 — Gestão de imagens

### Entregas

- Criar acervo curado por direção e contexto.
- Cadastrar proporção, contexto, alt, focal point e restrições de cada imagem.
- Permitir substituição por projeto e seção.
- Criar fallback gráfico quando não houver fotografia adequada.
- Validar peso, resolução e crop responsivo.

### Critério de aceite

- Nenhum layout quebra sem imagem e nenhuma imagem é usada fora de contexto.

## Fase 9 — Editor visual

### Entregas

- Editar conteúdo, imagens e configurações por seção.
- Adicionar, remover, duplicar e reordenar seções.
- Trocar direção global ou variante individual.
- Exibir recomendações e alertas sem bloquear escolhas livres.
- Implementar histórico, desfazer e persistência.
- Criar preview real de mobile, tablet e desktop.
- Disponibilizar importação, revisão e substituição do lead de origem.

### Critério de aceite

- Um usuário consegue personalizar profundamente um site sem alterar código.

## Fase 10 — Exportação e publicação

### Entregas

- Gerar site estático independente do editor.
- Preservar interações, formulários, SEO e metadados.
- Otimizar imagens, fontes, CSS e JavaScript.
- Criar ZIP ou integração de publicação.
- Incluir checklist e relatório de validação.

### Critério de aceite

- O pacote exportado funciona sozinho e está pronto para hospedagem.

## Fase 11 — QA e automação

### Entregas

- Testes de schema, composição e troca de variantes.
- Screenshots automáticos em viewports definidos.
- Testes de navegação, formulário, teclado e contraste.
- Auditoria de performance e acessibilidade.
- Comparação visual antes de cada entrega.

### Critério de aceite

- Falhas estruturais, responsivas ou funcionais impedem a aprovação da entrega.

## Fase 12 — Geração assistida

### Entregas

- Transformar briefing em estratégia editorial.
- Recomendar direção, composição, variantes e imagens.
- Produzir primeiro rascunho de copy.
- Explicar decisões e indicar informações que exigem confirmação.
- Nunca publicar automaticamente sem revisão.

### Critério de aceite

- A automação acelera um processo já validado sem reduzir a qualidade ou uniformizar os sites.

## Primeira versão utilizável

A primeira versão não precisa incluir todas as fases. O MVP deve conter:

- um nicho jurídico inicial;
- importação e revisão de lead via JSON;
- três direções artísticas;
- três sites completos validados;
- biblioteca das seções essenciais;
- conteúdo editável por dados;
- composição manual;
- export estático;
- QA nos três viewports.

Editor avançado e geração assistida ficam para depois da validação desse núcleo.

## Ordem imediata de trabalho

1. Escolher stack e perfil jurídico do primeiro site.
2. Definir briefing, schema de conteúdo e schema de importação.
3. Implementar importação e revisão de leads jurídicos.
4. Definir tokens da primeira direção artística.
5. Desenhar o primeiro site completo.
6. Implementar e validar mobile, tablet e desktop.
7. Somente depois iniciar o segundo site.

## Documentos-base

- `ADVOCACIA_SITE_SYSTEM.md`: regras de produto, conteúdo e personalização.
- `REFERENCIAS_VISUAIS_ADVOCACIA.md`: análise visual, componentes e variáveis extraídas.
- `PLANO_IMPLEMENTACAO.md`: sequência de execução e critérios de aceite.
