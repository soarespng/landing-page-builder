# Orientação dos agentes

## Produto e contexto

Leia `PRODUCT.md` antes de gerar pilotos e `DESIGN.md` antes de alterar frontend. O plano vigente está em `docs/PLANO_PRODUTO_SITES_ADVOCACIA.md`; a operação está em `docs/FLUXO_AGENTES.md`. Documentos de checkpoints anteriores registram histórico, não garantem que o fluxo atual foi validado.

Para correções e evolução do gerador, siga a ordem e os critérios de aceite de `docs/PLANO_EXECUCAO.md`. Os itens desse documento estão planejados; não tratá-los como implementados sem evidência.

O usuário vende criação de sites de advocacia por aproximadamente R$ 1.000, entrega código e publica na conta do cliente. Não oferece manutenção recorrente; evoluções são pagas. O público inclui qualquer oportunidade da base. Não transformar esta ferramenta interna em SaaS sem pedido.

## Skills e papéis

Ao criar conteúdo com skills, entregue os artefatos por cliente e o pacote consumível pelo Puck descrito em `docs/PACOTE_CRIATIVO.md`; importar dados brutos não executa skills. Imagens próprias devem ser geradas e preenchidas nos componentes quando o piloto incluir criação visual. Google Maps deve ser incorporado, com endereço e rotas como alternativa. Valide mudanças criativas no cliente em trabalho, sem reprocessar toda a base a cada ajuste.

Para produzir um piloto a partir dos dados de um cliente, use `.agents/skills/piloto-advocacia/SKILL.md`. Para tarefas pontuais, carregue apenas a skill pertinente:

- Design, composição e revisão visual: `.agents/skills/impeccable/SKILL.md`.
- Escrita de textos: `.agents/skills/copywriting/SKILL.md`.
- Revisão de clareza e afirmações: `.agents/skills/copy-editing/SKILL.md`.
- Naturalidade e voz em português: `.agents/skills/humanizer/SKILL.md`.

Há papéis em `.codex/agents/`: `direcao_visual`, `copy_juridica`, `frontend_puck` e `revisao_site`. O coordenador pode delegar subtarefas independentes e delimitadas a esses agentes, quando isso ajudar a entrega solicitada. Tarefas pequenas podem ser feitas diretamente. Herde modelo e esforço da sessão; não selecione modelos por conta própria. Se os papéis nativos não estiverem disponíveis, siga as mesmas instruções sequencialmente e informe essa limitação, sem alegar que agentes foram executados.

Designe arquivos diferentes aos agentes que escrevem. Copy e direção visual podem trabalhar em paralelo depois do briefing; implementação depende desses resultados. A revisão final deve ocorrer depois da implementação. Não spawnar uma equipe apenas para responder uma pergunta.

## Decisões do projeto prevalecem sobre sugestões das skills

- Preserve fatos, autoria das imagens e edições manuais. Não invente especialidades, OAB, depoimentos, prazos, resultados, equipe ou instalações.
- Nos pilotos, use a base como fonte de ramo, serviços, contatos, localização, reviews e fatos adicionais. Produza a copy e a identidade; não exija descrição institucional pronta para começar.
- Imagens dos pilotos são produzidas por nós para cada direção visual. Não importar fotos do Google Maps, Street View ou avatares de reviewers para o piloto. Não despriorizar clientes por fotos ausentes ou ruins. Use imagegen quando for produzir assets raster; CSS/SVG para formas e detalhes gráficos.
- Reviews são dados reais: preserve texto, autoria e nota ao exibi-los como depoimentos. Não inventar, humanizar ou reescrever a fala de um avaliador. Seleção e eventual resumo devem permanecer distintos de citação e não criar promessas.
- Marketing genérico é adaptado ao contexto jurídico brasileiro: linguagem informativa, profissional, sem promessas ou urgência artificial. Uma skill não comprova conformidade jurídica.
- Não criar credenciais ou métricas para preencher uma seção. Ausência de informação vira pendência ou omissão apropriada.
- Briefing específico do cliente prevalece sobre preferências estéticas genéricas. Regras contra clichês não são proibições universais de fontes, cores ou estruturas.
- Variedade exige composição, narrativa, tipografia e imagem; uma troca de cores não prova uma nova direção.
- Dados de clientes e propostas identificáveis ficam em `clients/<id>/`, ignorado pelo Git. Não misture dados de clientes nem envie a base inteira a ferramentas externas.
- Corrigir o gerador não autoriza publicação ou contato com clientes. Respeite a autorização concreta do pedido em curso.

## Implementação e validação

React/Vite/TypeScript e Puck são a base atual. Reutilize componentes que atendam ao briefing e adapte contratos explicitamente. Não remover famílias antigas só por terem nomes históricos: ainda possuem dependências ativas.

Preserve texto, mídia, estilo e ordem ao salvar, reabrir e trocar variantes. Não deixar resolvers sobrescreverem silenciosamente valores editados. Verifique estado vazio, título longo, falta de imagem e links de navegação após remoção de seções.

Use os scripts existentes em `package.json`: `npm test`, `npm run build` e QA relevante à alteração. O lockfile é `pnpm-lock.yaml`; para instalar/atualizar dependências, use pnpm e não crie outro lockfile. Mudanças apenas em documentação/configuração pedem validação de arquivos, não criação de testes de aplicação.

Quando alterar UI, verificar desktop/mobile no navegador com a skill disponível de browser. Distinguir teste executado de revisão estática. Preview e exportação precisam ser validados separadamente; HTML estático visualmente igual não prova que menus e acordeões funcionam.

## Higiene

Skills externas são cópias de versões fixadas em `.agents/skills/sources.lock.json`. Preserve licenças. Mantenha adaptações do produto neste arquivo e na skill de piloto, para facilitar atualização do material externo.

Não versionar dependências, builds, screenshots de QA, caches ou dados de clientes. Não alterar histórico Git para realizar limpeza. `exports/*-site/` contém projetos de entrega e não deve ser tratado como cache.
