# Execução — correções e evolução

Atualizado em 16/09/2026. Este documento ordena a execução do plano de produto. A **Entrega 1 foi implementada e validada** conforme o registro em [ENTREGA_1_VALIDACAO.md](ENTREGA_1_VALIDACAO.md); as seguintes continuam planejadas. A preparação de ambiente, skills e agentes está concluída; isso não comprova que a etapa criativa esteja integrada ao gerador.

**Estado mais recente:** as quatro etapas de integração criativa solicitadas foram implementadas e verificadas com Ingrid e Pamella. Há rotina assistida, direção registrada antes da montagem, novos componentes e revisão da saída. Leia [QUATRO_ETAPAS_IMPLEMENTADAS.md](QUATRO_ETAPAS_IMPLEMENTADAS.md) e [FLUXO_PILOTO.md](FLUXO_PILOTO.md). Esse marco avança partes das entregas 2, 4 e 5 abaixo; não conclui todas as seis entregas do plano maior.

**Marco de 21/09/2026:** pipeline via Codex CLI e layout percentual implementados conforme [plano específico](PLANO_PIPELINE_TERMINAL.md) e [guia de uso](PIPELINE_TERMINAL.md). Os testes de criação/revisão usam subprocesso simulado; a geração criativa real ainda depende de autenticação local do Codex. Layout 50% + 50%, retomada e preservação de ajustes foram verificados no navegador. Este marco não conclui a exportação interativa nem as demais entregas abaixo.

## Evidência do primeiro teste — Ingrid Vieira

**Avanço posterior da Entrega 2:** pacote criativo importável, preservação dos blocos carregados e aplicação de imagem própria implementados e exercitados no piloto da Ingrid. Veja [PACOTE_CRIATIVO.md](PACOTE_CRIATIVO.md). Chamada automática de agentes pelo aplicativo, persistência completa entre projetos e conversão entre variantes seguem pendentes. O usuário confirmou que quer Google Maps incorporado e imagens geradas preenchendo as seções.

O teste executou a importação existente, a seleção das três famílias e o preview no Puck, sem criação de copy ou imagens por skills. Os prints repetiram as composições anteriores: instalar skills não faz o botão de importação executá-las. A entrada ainda usou o título SEO inteiro como nome, promoveu Street View a retrato, manteve textos genéricos e apresentou mapas incorporados que não funcionaram na experiência do usuário.

Correções incorporadas ao plano:

- Separar montagem inicial de um piloto com direção criativa. Mostrar essa distinção no Studio.
- Tratar o nome de apresentação conservadoramente, preservando título original e possibilidade de correção.
- Bloquear imagens do extract também em documentos Puck antigos e no caminho de exportação, sem apagar fontes brutas.
- Localização deve incorporar Google Maps, mantendo endereço e rotas como alternativa. Validar carregamento visual, não apenas a existência da URL.
- Remover retratos e imagens demonstrativas herdadas silenciosamente das famílias.
- Criar um contrato de entrada para o pacote criativo (copy por seção, direção, assets próprios, composição e revisão), consumido pelo gerador. A estrutura aprovada precisa chegar ao Puck sem edição de código por cliente.
- Registrar quais etapas criativas de fato foram executadas e a origem do conteúdo; não marcar uma skill como executada apenas por estar instalada.
- Repetir o mesmo teste com Ingrid após as correções e comparar os artefatos, sem declarar redesign quando houve apenas correção técnica.

## Resultado esperado

Selecionar um cliente da base, organizar seus fatos, produzir copy e imagens próprias, montar uma página com identidade específica, editar sem perda e entregar código independente na conta do cliente. Oferta de criação em torno de R$ 1.000, sem manutenção recorrente.

A base fornece ramo, sinais de serviços, contatos, localização, reviews e outros fatos. As imagens de Google Maps, Street View e avatares de avaliadores não entram nos pilotos. Falta de descrição pronta ou de fotos não bloqueia a criação.

## Ordem e dependências

1. Dados e seleção do cliente.
2. Edição e mídia persistentes.
3. Exportação independente funcional.
4. Direções visuais, copy e componentes suficientes para seis composições.
5. Produção assistida e medição em lote pequeno.
6. Entrega comercial e limpeza final do legado substituído.

As entregas 1–3 formam o primeiro fluxo completo usando a biblioteca existente. A definição de referências e briefing pode avançar durante as correções. A multiplicação de componentes depende da estabilidade dos contratos de edição/exportação.

## Entrega 1 — importar a base e escolher o cliente (P0)

**Problema:** o fluxo em `src/components/SiteBuilder.tsx` usa o primeiro registro importado. O normalizador trata URLs diversas como website e deriva WhatsApp a partir de telefone.

**Trabalho:**

- Mostrar registros importados com busca por nome e seleção explícita. Não começar com dashboard comercial completo.
- Separar site, WhatsApp, rede social, agregador e ausência. Preservar a URL original para rastreabilidade.
- Distinguir telefone de WhatsApp indicado na fonte ou confirmado; não inferir disponibilidade do serviço só pelo número.
- Preparar briefing factual com ramo, serviços sugeridos pela fonte, contato, localização, reviews e informações adicionais.
- Aproveitar texto de publicações e biografias como indícios rastreáveis. Não interpretar `confidence:1` em categoria como confirmação profissional.
- Separar dados brutos de conteúdo e assets de apresentação. Impedir que fotos importadas virem automaticamente mídia do piloto, incluindo imagens de posts e avatares.
- Tratar nomes com complementos SEO, incorporar mapa e manter endereço e acesso às rotas.
- Preservar texto, autoria e nota de reviews. Não passar citações pelo gerador de copy.

**Arquivos de entrada:** `src/components/SiteBuilder.tsx`, `src/lib/google-places.ts`, `src/studio/data/normalize-business.ts`, `business-schema.ts`, `business-selectors.ts` e `content-availability.ts`.

**Aceite:** importar os 54 registros; selecionar três clientes diferentes sem misturar dados; website/contato corretamente classificados; ramo e pendências visíveis; nenhuma imagem do Maps renderizada no piloto ou exportada. URLs originais podem permanecer no dado bruto interno.

## Entrega 2 — personalização que permanece salva (P0)

**Problema:** resolvers recompõem campos e a preparação do preview reaplica propriedades da identidade. A preservação explícita cobre apenas parte da copy. A troca de componentes reutiliza propriedades de formatos distintos.

**Trabalho:**

- Definir um documento versionado por projeto, com uma fonte de verdade para conteúdo, design, mídia e composição.
- Separar preenchimento inicial, sincronização de dados e mudanças manuais. Prioridade: edição manual > conteúdo aprovado > sugestão > padrão.
- Persistir escolhas de cores, tipografia, densidade, imagem e enquadramento; expor controles globais úteis no Puck.
- Definir/importar pacote criativo versionado com copy por seção, direção, assets próprios e evidências de revisão. A importação comum não equivale à execução das skills.
- Permitir adicionar/escolher imagens próprias. Gravar assets de forma durável: não depender de uma URL `blob:` de sessão ou caminho absoluto local.
- Converter conteúdo ao trocar componentes da mesma função. Mostrar perdas incompatíveis antes de aplicar e preservar possibilidade de desfazer.
- Recalcular links de navegação e evitar IDs duplicados ao inserir/remover/reordenar seções.
- Migrar documentos antigos sem descartar silenciosamente dados. Manter exportação/importação do projeto como recuperação inicial.

**Arquivos de entrada:** `src/puck/config.ts`, `runtime.tsx`, `identities.ts`, `PuckStudio.tsx`, `src/types/saved-project.ts`, `src/lib/project-store.ts` e os contratos de componentes.

**Aceite:** editar título, apresentação, FAQ, cor, imagem e ordem; salvar; recarregar; abrir outro cliente e voltar; trocar variante; abrir preview. Tudo compatível deve permanecer, e mudanças incompatíveis precisam ser explícitas. Importação de dados não pode restaurar foto do Maps nem sobrescrever asset próprio.

## Entrega 3 — gerar um produto independente (P0)

**Problema:** a exportação atual usa `renderToStaticMarkup` sem incluir a execução das interações React. Paridade visual do HTML não comprova um site funcional.

**Trabalho:**

- Definir uma saída estática com JavaScript necessário às interações, reaproveitando renderização compartilhada onde adequado.
- Empacotar código do site individual, assets, dependências/lockfile, instruções e build publicável.
- Excluir Studio, base de prospecção, dados de outros clientes e segredos do pacote entregue.
- Garantir que menu mobile, acordeões, seletores, âncoras e contato funcionem fora do gerador.
- Usar arquivos de mídia/fontes portáveis, sem depender de caches locais ou URLs temporárias.

**Arquivos de entrada:** `src/lib/static-export.ts`, `src/puck/runtime.tsx`, `PuckStudio.tsx` e projetos existentes em `exports/*-site/` como referência, não como prova de exportação dinâmica pronta.

**Aceite:** gerar o projeto de um cliente, construir/servir a partir de uma pasta independente e verificar as interações com o Studio fechado. Código, mídia e conteúdo correspondem à última versão salva.

**Primeiro marco:** um cliente escolhido da base percorre importação → edição → imagem própria → preview → exportação funcional. Esse fluxo deve estar confiável antes de aumentar o catálogo.

## Entrega 4 — identidade e variedade visual (P1)

**Trabalho:**

- Escolher três briefings diferentes da base para validar narrativas e necessidades; Patrícia, Pamella e Simone são a amostra sugerida, não uma seleção comercial definitiva.
- Definir três direções visuais com referências comentadas. Produzir duas composições por direção, com diferenças de estrutura e ritmo.
- Separar estrutura do componente, tokens de identidade e conteúdo. Validar combinações; não oferecer mistura arbitrária de tudo com tudo.
- Produzir imagens próprias por conceito: assunto, cena, luz, paleta, proporção e ponto focal. Usar imagegen quando essa etapa for executada. Otimizar assets para a página entregue.
- Escrever copy a partir dos fatos e serviços identificados; revisar clareza, voz e sustentação das afirmações.
- Executar as skills aplicáveis sobre o briefing e salvar seus resultados no pacote criativo da Entrega 2. O teste de aceite deve comprovar que copy, mídia e composição desse pacote foram consumidas pelo Puck.
- Criar somente componentes/variantes necessários às seis composições. O alvo é qualidade das páginas, não quantidade de itens no catálogo.
- Mostrar miniaturas e controles compreensíveis. Isolar CSS que ainda dependa das famílias antigas onde isso provocar incompatibilidade.

**Papéis:** copy_juridica e direcao_visual podem trabalhar em paralelo sobre o mesmo briefing; frontend_puck integra; revisao_site verifica o resultado. Skills externas entram conforme a tarefa, sem carregar todas para cada alteração.

**Aceite:** seis composições comparáveis lado a lado, distintas também em tons de cinza, com layouts mobile deliberados. Trocar identidade altera tipografia, mídia e composição quando solicitado, preservando o conteúdo. Não basta trocar a paleta. Não usar retratos gerados como identificação do advogado.

## Entrega 5 — diminuir o trabalho por piloto (P1)

**Trabalho:**

- Consolidar o fluxo briefing → copy → direção → assets → Puck → revisão numa rotina do projeto.
- Regenerar apenas um título, trecho, seção ou proposta, mantendo o restante fixado.
- Registrar escolhas visuais e comparar com os últimos pilotos, sugerindo alternativas compatíveis quando houver repetição forte.
- Reaproveitar assets e tratamentos próprios quando coerentes; medir custo e tempo de geração para decidir o que vale individualizar.
- Medir dez pilotos: tempo humano, tempo total, custo de imagens/IA e motivos de retrabalho. IA dentro do botão do aplicativo é uma integração posterior se o fluxo no Codex se provar útil; não é requisito desta entrega.

**Aceite:** produzir dez pilotos com rastreabilidade de fatos e escolhas, sem corrigir código manualmente para cada cliente. Meta experimental: mediana de até dez minutos de trabalho humano por piloto. Não confundir mediana com pior caso; registrar p90 e desvios. Rever o escopo caso a meta não seja atingida.

## Entrega 6 — entrega comercial e evolução contínua (P2)

**Trabalho:**

- Homologar hospedagem comercial compatível com o pacote; testar domínio e deploy na conta do cliente quando autorizado. Não assumir Vercel Hobby como hospedagem comercial gratuita.
- Definir o que os R$ 1.000 incluem: primeiro domínio, rodada de revisão, correções da entrega e transferência de código/contas. Evoluções posteriores são contratadas à parte.
- Concluir SEO básico, título/descrição, compartilhamento, acessibilidade, performance e contato no site exportado.
- Avaliar resultados em um lote comercial pequeno: resposta, fechamento, objeções, margem e revisões. Envio de propostas depende de autorização específica; não é automático ao gerar piloto.
- Remover legado apenas depois de mapear chamadas, migrar documentos necessários e passar regressões. Arquivar planos históricos quando a nova implementação os substituir, mantendo referências úteis.

**Aceite:** um cliente pode receber e manter o site em suas contas, sem dependência operacional do vendedor. Registrar os passos, custos e limitações da entrega. Crescer o catálogo conforme objeções e necessidades observadas.

## Regras de execução

- Entregas pequenas, com demonstração concreta e relato do que mudou. Identificar o que foi testado e o que segue pendente.
- Reaproveitar testes existentes; adicionar regressões para perda de edições, mistura de dados, mídia indevida, conversão entre componentes e exportação interativa.
- Verificar UI alterada em desktop/mobile no navegador; casos de título longo, poucos dados, ausência de reviews e contato incompleto. Não usar falta de screenshots como aprovação visual.
- Validar alterações criativas no cliente em trabalho. Reprocessar a base inteira somente quando mudanças do importador ou risco de regressão entre registros justificarem.
- Não reescrever todo o sistema, construir CRM, disparador comercial, portal do cliente ou backend de manutenção como pré-requisito.
- Sem prazos fechados antes da reprodução das falhas P0. Ao concluir as entregas 1–3, estimar as restantes com base no trabalho observado.

## Próximo lote concreto

O pacote criativo já chega ao Puck pela rotina assistida, com imagens incorporadas, projetos separados, backup e troca segura das três novas aberturas. O próximo lote é concluir a exportação interativa independente da Entrega 3 e a conversão dos componentes legados que ainda não compartilham contrato. Continuam pendentes as seis composições completas de três direções e a medição dos dez pilotos; o teste atual abrange dois clientes.
