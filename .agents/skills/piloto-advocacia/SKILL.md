---
name: piloto-advocacia
description: Analisa dados de um escritório e coordena briefing, copy, direção visual, implementação Puck e revisão para um piloto de site. Use em pedidos de piloto ou planejamento de um cliente; execute somente as etapas solicitadas.
---

# Pilotos de advocacia

Leia AGENTS.md, PRODUCT.md e, para frontend, DESIGN.md a partir da raiz do projeto. Consulte docs/FLUXO_AGENTES.md para os papéis. As instruções e decisões do usuário prevalecem sobre preferências genéricas das skills externas.

## Entrada e briefing

Aceite JSON, texto, planilha ou materiais já disponíveis; não exija um formulário completo para começar. Se houver planilha ou documento que demande extração, use a skill de formato disponível. Leia apenas os clientes necessários.

Crie clients/<id>/briefing.md para o cliente solicitado, com:
- fatos e origem: nome, localização, contatos, atuação e apresentação;
- classificação de cada informação relevante: confirmada pelo cliente, encontrada na fonte, inferida ou ausente;
- ramo e serviços com suas fontes, contatos, localização, reviews e demais fatos relevantes;
- necessidades de imagens próprias para a direção visual; fotos do Maps não são insumo nem critério de seleção;
- público e objetivo, distinguindo hipóteses de decisões;
- lacunas que afetam copy, composição ou publicação.

Uma categoria do Maps é um sinal, não comprovação de especialidade. Por decisão do produto, todos os sites usam WhatsApp nos CTAs e ícone flutuante no canto inferior; nunca usar tel:. Na ausência de URL específica, usar o número cadastral como destino proposto, sem inventar número e sem afirmar que a conta está ativa. Sem contato válido, registrar pendência. Não transformar avaliações em promessa de resultado. Não publicar imagens ilustrativas como retratos ou instalações reais.

Se o pedido for apenas avaliar a base, entregue diagnóstico dos dados factuais aproveitáveis, variações possíveis e lacunas de ramo, serviços, contatos, localização e reviews. Não avaliar fotos do Maps como condição para os pilotos. Não criar sites ou iniciar contato como efeito colateral.

## Copy e direção

No fluxo NEW contextual (`experiment --flow new`), seguir `docs/CONTEXTUAL_EDITORIAL_NEW.md`: BUSINESS CONTEXT pode sustentar EDITORIAL CONTENT educativo e comercial, sem declarar serviço confirmado. Categoria genérica sustenta conteúdo geral; nome/descrição claros podem sustentar ramo específico. Temas informativos não precisam ser rotulados como supostos serviços; devem ser apresentados como informação geral. Credenciais, experiência, equipe, modalidades, gratuidade e resultados empresariais exigem fonte. Toda página NEW precisa materializar uma estratégia visual com asset autorizado/editorial ou gráfico próprio: zero fotografias é válido, zero intenção visual não. OLD mantém seu contrato histórico.

Quando o pedido incluir redação, leia ../copywriting/SKILL.md; revise com ../copy-editing/SKILL.md e use ../humanizer/SKILL.md para naturalidade. Trabalhe em português brasileiro. Adapte heurísticas de marketing ao tom profissional: sem urgência artificial, garantias de resultado ou fatos inventados. Não usar números ilustrativos dos exemplos como dados do cliente. A revisão final deve preservar nomes, contatos e demais fatos. A copy pode ser criada a partir dos serviços identificados; não exigir apresentação institucional pronta. Reviews exibidos como depoimentos preservam o texto, autoria e nota reais e não passam por humanização ou reescrita. Não atribuir serviços ao profissional sem sinais na base ou confirmação.

Em previews que incluam proposta de conteúdo, áreas sem confirmação podem aparecer como sugestões editoriais: identifique cada hipótese no briefing e mantenha aviso visível junto à seção, além do aviso geral de prévia. Não apresente essas sugestões como especialidades comprovadas nem as inclua como serviços factuais nos metadados. A falta de confirmação não exige uma página vazia: desenvolva temas pertinentes, imagens próprias e uma composição completa, sem inventar credenciais, biografia ou resultados.

Grave clients/<id>/copy.md com textos por função da seção, origem das afirmações e pendências internas separadas do texto público. A linguagem precisa ser específica o suficiente para não servir igualmente a qualquer escritório.

Para direção visual, leia ../impeccable/SKILL.md e apenas as referências necessárias. Registre clients/<id>/direcao.md: conceito, razões da escolha, estrutura do hero, sequência, tipografia, mídia, proporções e comportamento mobile. Não confundir a identidade do gerador com a do cliente. Produza imagens próprias coerentes com o conceito, usando imagegen para assets raster quando essa etapa for solicitada. Não usar fotos do Maps, Street View ou avatares de avaliadores nos pilotos. A ausência de fotos do cliente não impede o trabalho. Formas gráficas simples devem usar CSS/SVG. Imagens ilustrativas não representam a equipe ou as instalações reais do lead.

Compare com pilotos disponíveis: variar nome/cor não conta como diversidade de composição. Não criar variação aleatória contra marca ou preferência informada.

## Implementação e revisão

Exceção operacional para geração rotineira pela pipeline econômica: não delegar, não montar relatórios repetitivos e não executar builds/testes/revisões por ferramentas de IA. Entregar a resposta criativa estruturada; o script materializa os arquivos e executa os guardrails. Aplicar o conteúdo das skills fornecido no contexto sem reler os mesmos arquivos. Revisão visual é opcional e nunca é declarada executada por omissão. Essa exceção não altera tarefas explícitas de implementação ou revisão assistida.

Só implementar quando o escopo solicitado incluir essa etapa. Use React/Puck existente, contratos claros e alterações delimitadas. O cliente precisa manter o conteúdo ao trocar variantes ou reabrir o projeto.

Use os papéis direcao_visual e copy_juridica em paralelo apenas se houver tarefas independentes. Passe a frontend_puck o briefing e as escolhas resultantes. revisao_site trabalha sobre o resultado implementado; o coordenador integra e corrige. Se não houver ferramenta de subagentes, execute sequencialmente.

Verifique a parte alterada: persistência de conteúdo e estilo, dados incompletos, interação no celular, navegação, console e exportação fora do editor. Grave clients/<id>/revisao.md com testes executados, achados e limitações; não converter falta de teste em aprovação.

Entregue os caminhos dos artefatos e o estado: diagnóstico, proposta, piloto ou pronto para publicação. Preparar piloto não autoriza publicar, comprar domínio ou enviar mensagens. Siga a autorização real da sessão quando essas ações forem pedidas.
