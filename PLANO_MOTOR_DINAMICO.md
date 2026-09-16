# Plano de implementação — motor visual dinâmico

## Objetivo

Transformar os três sites aprovados em uma biblioteca inicial de estruturas, capaz de produzir direções distintas por meio de perfil visual, receitas, tokens, composição e revisão humana.

## Checkpoint 1 — Contratos versionados — concluído

- Documento do construtor na versão 2.
- Migração automática de documentos anteriores.
- Contratos de perfil visual, evidências, tipografia e receita.
- Registro declarativo dos componentes e capacidades.
- Critério: documentos antigos e novos compilam e renderizam.

## Checkpoint 2 — Motor de decisão — concluído

- Análise do lead em eixos graduais.
- Seis receitas iniciais em quatro arquétipos.
- Três recomendações determinísticas por projeto.
- Evidências, confiança e ressalvas em cada recomendação.
- Critério: mesma entrada produz o mesmo resultado e toda sugestão é explicável.

## Checkpoint 3 — Recomendações no Studio — concluído

- Cards de direção recomendada.
- Exibição de confiança, sinais e pendências.
- Aplicação não destrutiva: preserva ordem e variantes montadas.
- Critério: trocar direção não apaga a composição manual.

## Checkpoint 4 — Tokens semânticos — concluído

- Adaptador compartilhado de cor, tipografia, raio e linha implementado.
- Migrar estilos restantes das famílias para tokens de componente.
- Remover cores e fontes de identidade hardcoded das estruturas reutilizáveis.
- Critério: toda variante assume integralmente a identidade ativa.

## Checkpoint 5 — Controles por capacidade — concluído

- Mostrar apenas controles suportados por cada componente.
- Adicionar posição de imagem, tratamento, colunas e contraste.
- Validar combinações por viewport.
- Critério: o editor oferece liberdade sem produzir estados quebrados.

## Checkpoint 6 — Conformidade — concluído

- Classificar copy e dados como seguros, pendentes ou sujeitos a revisão.
- Controlar prova social, alegações, especialidades e consentimento de imagens.
- Bloquear export quando houver pendências críticas.
- Critério: nenhum dado sensível ou promocional é publicado automaticamente.

## Checkpoint 7 — Persistência e diversidade — concluído

- Salvar, duplicar e renomear projetos.
- Salvar uma composição aprovada como nova receita.
- Calcular similaridade com projetos anteriores.
- Critério: o sistema evita repetição e permite ampliar a biblioteca sem duplicar sites.

## Checkpoint 8 — Exportação e QA — concluído

- Exportar o projeto dinâmico como site independente.
- Testar responsividade, teclado, contraste, links, conteúdo e performance.
- Gerar checklist final de publicação.
- Export HTML autônomo, QA estrutural e bloqueio por contraste implementados.
- Viewports normalizados em 390 × 844, 820 × 1180 e 1440 × 1000.
- Camada responsiva comum aplicada às três famílias e ao HTML exportado.
- Teste automatizado do contrato de viewports e breakpoints implementado.
- Playwright/Chromium instalado e nove capturas full-page aprovadas sem overflow horizontal ou erros de console.
- Critério: export autônomo aprovado nos três viewports e sem pendências críticas.

## Validação contínua

Cada checkpoint exige TypeScript sem erros, testes automatizados e build de produção concluído.
