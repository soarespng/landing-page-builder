# Factory — progresso e checkpoints

## Reinício da base — 10/11/2026

Clientes, exports, design-system e arquivo legado anteriores foram retirados do workspace por solicitação do usuário. As evidências privadas dos checkpoints abaixo estão na cópia externa indicada em [limpeza](CLEANUP_PLAN.md). São registros históricos, sem aprovação automática de novos benchmarks. Acervo visual e dataset de leads permanecem.

## Checkpoints de inteligência visual — 04/11/2026

Acervo com 35 registros e 15 fontes visuais permitidas; consulta por área/técnica recuperada em processos novos. Três páginas jurídicas assistidas após recuperação efetiva, capturas 1440/768/390, revisão independente e correção pontual F1 do rail Imobiliário 768. Aprovação humana permanece pendente. Dez fontes visuais são do mesmo autor; fontes premium/jurídicas obrigatórias ficaram em metadados por acesso/permissão. Sem alegar inspeção visual delas, qualidade comercial comprovada ou geração CLI autônoma. [Relatório](VISUAL_QA_REPORT.md).

## Estado vigente — visual generation first, 04/11/2026

Três novos clientes reais da base (VG/Família, ACS/Empresarial e Felipe Franklin/Imobiliário), com autoria assistida local, direções distintas e React independente. Build e QA 1440/768/390 PASS; nove combinações de interações reais PASS. Revisão independente pediu oito correções e uma regressão mobile; resolução confirmada no escopo desses achados. Anna original preservada e renderizada de cópia privada. Sem chamada externa de geração, imagegen, deploy ou contato; custo da sessão desconhecido. Não homologado como geração autônoma repetível nem liberado comercialmente.

[Direção](ART_DIRECTION_REPORT.md), [aceite visual](VISUAL_ACCEPTANCE.md), [arquitetura](GENERATION_ARCHITECTURE.md). Evidências privadas: clients/_acceptance/visual-first-20261104-01/.

## Estado vigente — 03/11/2026, especialização jurídica

Implementados briefing profissional declarado/confirmado, dez contextos de descoberta, política versionada com fontes oficiais, triagem do texto renderizado e gate de revisão profissional para liberação comercial. Cinco estudos jurídicos fictícios e outro rascunho de cliente real passaram por build e capturas 1440/768/390 com correções delimitadas. Criação assistida local; nenhuma chamada externa CLI de criação, imagegen, deploy ou envio de mensagem. Não homologado como geração autônoma repetível, conformidade OAB ou pronto para vendas. Capturas/revisão e limitações em [VISUAL_QUALITY_REPORT.md](VISUAL_QUALITY_REPORT.md) e [FACTORY_ACCEPTANCE.md](FACTORY_ACCEPTANCE.md). Abaixo, conservar as evidências anteriores e sua cronologia; testes não jurídicos e sugestão de validá-los deixaram de ser direção ativa.


## Recuperação da direção de arte — 03/11/2026

Investigação diferenciou criação por CLI do benchmark e criação assistida do resultado criticado. Não foi comprovada perda de capacidade gráfica: React/CSS/SVG/camadas continuavam disponíveis. Falha identificada na escolha criativa e no aceite baseado em QA técnico; enfraquecimento do briefing e falta de referências são contribuintes plausíveis, sem causalidade isolada medida.

Novas execuções exigem ART-DIRECTION.json estruturado, incluído no hash e nos snapshots privados. `factory art-review` registra avaliação por capturas completas, dez critérios com evidência e limites, sem score/contagem de imagens. Aprovação/exportação de novas execuções exige revisão de arte atual, além dos controles comerciais existentes. Legacy não é migrado silenciosamente.

Três estudos assistidos foram renderizados em 1440/768/390, incluindo dois cenários não jurídicos explicitamente fictícios. Revisão independente encontrou falhas apesar do QA PASS, pediu correções e confirmou os achados resolvidos. Build/testes/browser e interações de teclado/toque emulado PASS. Relatório/evidências privados: `clients/_acceptance/art-recovery-20261103-01/VISUAL_REGRESSION_ANALYSIS.md`. Criação automática pela CLI continua sem homologação (login indisponível); sem raster pago, publicação ou contato. Custos da sessão desconhecidos, não declarados zero.

## Conteúdo e qualidade de geração — 03/11/2026

Inventário de evidências por execução (`CONTENT-PLAN.json`), exigência de plano semântico no prompt, tipografia/contraste/nomes acessíveis/links/encoding com bloqueios no QA e captura tablet 768. LocationMap agora prefere endereço/rota sem iframe, com estados internos de configuração, endereço insuficiente, timeout/erro. Capturas de abertura corrigidas para aguardar scrollY=0. Sem catálogo, Puck ou novos pacotes; usuário confirmou React/CSS e edição JSON.

Nova página de outro registro da base criada assistidamente nesta sessão e verificada pelo prepare/build/QA da Factory; não é homologação do comando generate. Evidências e relatórios privados em `clients/_acceptance/quality-20261103-01/`. Build/testes/browser PASS. Diversidade automática dos cinco segmentos, aprovação comercial, exportação desta versão e deploy continuam pendentes; não foram substituídos por mocks nem autorizados ficticiamente. Custo da sessão desconhecido, sem chamada externa de geração/deploy.

## Validação local independente — 02/11/2026

Escopo confirmado: somente validação local. `npm run build`, `npm test` e `npm run test:browser` PASS. Cópia privada da Anna `blockers-fix-20261021-01-1` instalada com pnpm 10.34.5 fora do workspace, sem node_modules/dist copiados nem dependências vinculadas à raiz; instalação e build próprios PASS. Mesma máquina/store compartilhado, não homologação de outro OS/máquina.

QA do build independente PASS em Edge/Playwright 1440/390: overflow zero, sem erros JS/HTTP locais, âncoras/disclosures válidos e menu mobile funcional. Capturas completas inspecionadas, hashes de React/CSS/conteúdo/mapa preservados. Textos auxiliares de 9–11px e fontes TTF pesadas registrados; Google Maps continua em fallback útil, sem comprovação de tiles. Nenhuma edição visual ou aprovação pública. Evidências privadas: `clients/_acceptance/validation-20261102-01/REPORT.md`, `independent.json`, capturas e lock próprio.

CLI Codex presente mas sem login; Vercel ausente do PATH. Zero criação paga, exportação aprovada, deploy ou contato. Homologação externa e aprovação humana permanecem pendentes.

## Correção dos bloqueios de aceite — 21/10/2026

- Scanner de segredos compartilhado com AWS, chaves privadas e tokens; testes positivos/negativos e erros sem valores. Exportação e cache/payload rechecados. Sem uso de credenciais reais nas fixtures.
- Contrato único de conteúdo em free-site.ts: `src/content.json`, raiz objeto, estrutura interna livre; prompt, README e validação alinhados. Browser comprova edição por JSON sem nova criação.
- Fonte independente LocationMap no scaffold, com timeout/erro, endereço/rota sempre visíveis e retry. QA distingue fallback útil de tiles comprovados e de mapa vazio. Sem catálogo/editor/runtime novo.
- Dois sites existentes revalidados em cópias `blockers-fix-20261021-01-0/1`, desktop/mobile. Quatro aberturas idênticas por hash; páginas completas inspecionadas, sem regressão observada fora da localização. Originais, JSON e evidências anteriores preservados.
- Evidências: `clients/_acceptance/fixes-20261021-01/`; detalhes e caminhos em [FACTORY_ACCEPTANCE.md](FACTORY_ACCEPTANCE.md). Testes/build/QA locais; zero criação paga, envio ou deploy. Google Maps externo continua sem pintura homologada; fallback funcional resolve a área vazia. Aprovação estética humana e homologações externas permanecem pendentes.

## Consolidação e arquivo reversível — 21/10/2026

**Concluída a redução da superfície ativa; sem purga de histórico/dados e sem homologação fictícia de deploy.** Fonte única de operação: [FACTORY_OPERATIONS.md](FACTORY_OPERATIONS.md). [Inventário exato e resultado](CLEANUP_PLAN.md), arquivo e recuperação (material anterior retirado do projeto em 10/11/2026).

- Estado anterior: 256 entradas Git, incluindo staged/unstaged/untracked. Status, índice e patches preservados privadamente em `clients/_operacao/cleanup-20261021-01/`. Patch staged conferido byte a byte após as mudanças: inalterado. Nenhum reset/stage/commit ou mudança de histórico.
- 278 arquivos movidos reversivelmente em quatro grupos: código do builder (122), CLIs/testes/experimentos (84), documentos/planos (51), assets/configurações (21). Outros 44 arquivos copiados como snapshots. Manifest com caminho/hash/tamanho/rastreamento para todos os 322 arquivos. Recuperação integral para pasta isolada executada e conferida.
- src passou de 127 arquivos para cinco módulos factuais; scripts de 98 para 18 arquivos atuais; comandos npm de 41 para 11. O histórico ocupa espaço no archive: redução da execução ativa, não promessa de purga física do repositório.
- @puckeditor/core, lucide-react e @vitejs/plugin-react removidos da raiz após arquivar consumidores. pnpm 10.34.5 atualizou o lockfile e relatou 149 pacotes retirados da instalação local. Tipos Node já utilizados foram declarados diretamente. Store compartilhado não foi limpo.
- Utilitários de deploy extraídos para deploy-cli.mjs; import dinâmico da Factory não carrega mais site-publishing/pilot-pipeline. Sem alteração de comportamento de geração, exportação ou interpretação da URL.
- README/AGENTS/PRODUCT/DESIGN e arquitetura alinhados à Factory. Três guias operacionais consolidados, preservando stubs para links; referências históricas usadas por instruções antigas apontam à operação vigente e ao original arquivado. Skills externas/licenças e papéis preservados, com piloto/Puck fora do padrão ativo.
- Build da raiz agora verifica TypeScript da CLI/dados; não empacota o antigo editor. Sites continuam com builds Vite próprios, exercitados nos testes. Suíte principal cobre fatos, geração/local build, lotes/exportação/deploy com mocks, CRM e integridade estrutural/histórica.

### Verificações

Antes do primeiro movimento: npm test completo anterior PASS. Depois de cada grupo: suites Factory PASS. Após dependências/documentação: npm run build PASS, npm test PASS, npm run test:browser PASS em 1440/390 com fixture sintética; test:structure PASS para imports estáticos/dinâmicos literais, alvos CLI, links Markdown e hashes do arquivo. Restauração dos 322 arquivos e preservação do staged patch PASS.

Consistência package/lockfile conferida por `corepack pnpm install --lockfile-only --offline --frozen-lockfile --ignore-scripts`: PASS, sem reinstalação. Uma tentativa anterior de install offline no sandbox foi abortada pelo pnpm por ausência de TTY antes de purgar módulos; build e teste estrutural foram reconferidos e passaram. Não equivale a instalação limpa externa.

Não foram excluídos clients/, exports/*-site/, dist/ antigo, test-results/, logs, screenshots, caches, credenciais ou backups únicos. Não houve geração paga, publicação, pesquisa real ou envio comercial. Scripts privados históricos podem precisar da recuperação das ferramentas antigas em ambiente isolado; a antiga CLI Puck não é mantida na execução principal.

### Limites que continuam abertos

Criação real pela nova CLI, deploy real e instalação limpa de uma entrega fora do workspace ainda não estão homologados. Previews reais anteriores permanecem com mapa não comprovado e rejeição visual. As suites de mocks/QA não anulam esses limites. Dados e artefatos antigos não foram apagados para produzir uma falsa redução de tamanho; qualquer descarte futuro exige inventário/retensão e autorização próprios. Alterações do repositório permanecem sem commit para revisão do usuário.

## Pipeline comercial — 21/10/2026

**Implementada e testada com cinco cenários fictícios, sem contato externo, novas gerações pagas ou publicação.** Operação em [FACTORY_COMMERCIAL.md](FACTORY_COMMERCIAL.md).

Arquivos: `scripts/factory-commercial.ts`, `scripts/lib/factory-commercial.ts`, `scripts/factory-commercial.test.ts`, fixtures em `scripts/fixtures/commercial/cases.json`. Scripts npm factory:commercial e test:factory-commercial; teste incluído no npm test. Nenhuma dependência/lockfile alterada; motor visual e CRM anterior preservados.

- Resumo factual e presença digital indicada no registro; pesquisa HTML HTTPS com limites/validação de destinos e evidências importáveis para análise visual/contextual. Automação não é auditoria completa nem pesquisa ampla de redes sociais.
- Propostas versionadas com oportunidades rastreáveis, valor contextual, mensagem inicial/alternativa e preview quando disponível. Geração determinística sem IA paga; não substitui julgamento de copy ou verificação factual.
- CRM privado mínimo com estados comerciais, eventos/datas, canal, variante/hash da mensagem, resposta, próxima ação e lembretes locais. Contatos registrados são manuais; nenhum comando envia mensagem.
- Aprovação humana vinculada à versão/canal, revisão de finalidade e regras do canal. Nova mensagem/preview invalida aprovação. Deduplicação por identidade/contato e consulta ao acompanhamento anterior pelo ID. Não há sincronização universal com plataformas externas.
- Opt-out, supressão após exclusão/reimportação e retenção configurável. Contato público não implica autorização automática; controles não equivalem a certificação LGPD.

Validação: cinco negócios fictícios (advocacia familiar, consultoria tributária, oficina de bicicletas, ateliê de cerâmica e advocacia trabalhista), dez mensagens iniciais/alternativas. Evidências em `clients/_commercial-validation/five-proposals.json`, `crm-synthetic.json` e REPORT.md. Pesquisa e preview foram simulados; nenhum site externo foi consultado nesta validação e nenhum link público real foi inventado.

Avaliação: as cinco propostas citam uma situação concreta e benefício correspondente, sem promessa de faturamento/conversão, urgência falsa ou relação anterior. Iniciais com aproximadamente 52–59 palavras na fixture; alternativas mudam o ângulo. A estrutura de saudação/convite é compartilhada, mas os argumentos são específicos. Ainda exige revisão humana antes de uso real; não foi testada taxa de resposta ou eficácia comercial.

Testes: test:factory-commercial PASS (cinco cenários, transições, aprovação, versões, dedup, opt-out, resposta, preview simulado e destinos privados bloqueados); test:factory-batch PASS; typecheck dos módulos comerciais PASS usando os tipos Node já instalados; npm test PASS e npm run build PASS (avisos históricos de chunks). Não houve envio real, acesso a perfis reais ou mudança de estado comercial de clientes reais.

Próximo passo: pesquisar um prospect autorizado com observações públicas atuais, revisar a copy e a finalidade/canal por humano e vincular apenas preview aprovado/disponível. Essa validação operacional não autoriza envio nem altera os bloqueios visuais dos previews anteriores.

## Lotes, QA e preview — 21/10/2026

**Orquestrador local implementado; validação com mocks e dois projetos existentes concluída. Nenhuma geração paga ou publicação real.** Operação em [FACTORY_BATCH.md](FACTORY_BATCH.md).

Arquivos novos: `scripts/factory-batch.ts`, `scripts/lib/factory-batch.ts`, `scripts/factory-batch.test.ts`. package.json inclui factory:batch e test:factory-batch; suite de lote adicionada ao npm test. Motor livre, prompts e projetos originais preservados. Não houve limpeza do legado, dependências novas ou alteração de lockfile.

- Fila com concorrência padrão 1 (limite configurável 3), um estado privado por lote e execução isolada por job. Locks, retomada por etapas/hashes e falhas independentes.
- Sem retry de criação. Um retry explícito por etapa não criativa e uma correção por job; snapshots e capturas anteriores preservados.
- Orçamento controla admissões por chamadas/minutos/reserva estimada e tentativas de deploy. Tokens/custos desconhecidos não são convertidos em cobrança zero. Não existe teto monetário verificável na CLI, nem estimativa de hospedagem garantida.
- Revisão real por capturas registra localização/problema/impacto. Aprovação técnica não libera exportação/publicação. Permissões de privacidade/fatos/demonstração e autorização de deploy são específicas ao hash e conta/projeto.
- Upload estático somente em target preview; produção/domínio do cliente não são suportados. URL e verificação HTTP têm etapas separadas. Testes de deploy são simulados, sem evidência de homologação real.

### Evidência local

Lote: `clients/_factory-batches/existing-sites-20261021-01/batch.json`. Concurrency 1, orçamento de criação zero. Fonte dos dois jobs é o mesmo registro da Anna; são dois projetos distintos, **não dois clientes ou prova de escala**.

| Job / execução isolada | Build/QA | Capturas e revisão |
| --- | --- | --- |
| anna-original-free / `clients/anna-luiza-ferreira/runs/batch-validation-20261021-free-01/` | PASS 1440/390 antes e depois | Inicial: `qa/batch-initial-0-0/`. Correção: `qa/batch-corrected-2-0/`. Arquivos 1440-full.png e 390-full.png, além das aberturas e report.json. |
| anna-free-poc / `clients/anna-luiza-ferreira/runs/batch-validation-20261021-poc-01/` | PASS 1440/390 | `qa/batch-initial-0-0/{1440,390}-full.png`, aberturas e report.json. Composição original mantida. |

Inspeção das capturas: mapas vazios em ambos, com status painting-not-proven. Não se atribuiu causa à composição nem à rede sem prova. Na versão antiga, dados auxiliares de 10–11px foram corrigidos para 12px, sem alterar React/content.json. Revalidação: smallText vazio, overflow zero em ambas as larguras. O mapa continua pendente; uma rodada respeitada, sem disfarçar falha com outra composição. Na prova livre mais recente também há rótulos auxiliares pequenos; mantida sem polimento nesta rodada.

Os dois jobs ficaram **rejected / review-blocked**, deliberadamente sem aprovação para publicar. Retomada confirmada sem repetir build/QA ou perder as decisões. Exportação pública bloqueada; testes de exportação/deploy executados somente com mocks. Nenhuma autorização pública foi criada para esses clientes.

Evidências privadas adicionais: `clients/_factory-validation/` contém especificação do lote, revisões inicial/finais, correção e preservation.json. App.tsx e content.json correspondem aos originais; CSS inicial preservado nos snapshots. O aviso de demonstração foi acrescentado apenas às cópias antes do QA. As fontes históricas permanecem intocadas.

Testes desta etapa: test:factory-batch PASS (mocks); test:factory PASS; typecheck dos módulos de lote PASS; npm test PASS na suíte existente + Factory, teste de lote PASS separado; npm run build PASS, com avisos históricos de chunks do App. Detector sobre o CSS corrigido sem achados. Sem pontuação estética ou declaração de conformidade jurídica.

Próximos passos: comprovar pintura do mapa em ambiente de rede funcional; revisar os previews sem abrir uma segunda correção automática; somente então registrar aprovação/autorização aplicáveis e homologar um deploy isolado. Antes de geração nova, definir orçamento/taxas e autorização de transmissão do JSON específico. Não iniciar lote amplo com base nessa validação.

Atualizado em 21/10/2026. **Motor livre inicial implementado e testado localmente; validação criativa real bloqueada pela revisão automática de aprovação.** Nenhuma criação paga foi iniciada e nenhum deploy foi executado. O registro da auditoria abaixo continua histórico; a implementação posterior está documentada a seguir.

## Implementação do motor livre

- `scripts/factory.ts`: prepare/generate/run/build/qa/resume/preview/status, sem publicação. Uso e limitações em [FACTORY_GENERATION.md](FACTORY_GENERATION.md).
- `scripts/lib/factory.ts`: briefing factual/criativo, geração sem catálogo, uma tentativa, timeout/ferramentas limitados, tokens/logs/duração/arquivos/erros, snapshots e hashes. Não há preço inventado nem teto monetário garantido.
- `scripts/lib/factory-qa.ts`: build real, Playwright desktop/mobile, geometria, interações, mídia/contatos/reviews, capturas rotuladas e rejeição de build desatualizado. Estética continua pendente de revisão real.
- Extraídos `scripts/lib/free-site.ts` e `src/studio/data/select-client.ts`. Reexports e consumidores anteriores preservados em free-code/workflow; a nova CLI não importa o módulo Puck ou contratos do catálogo.
- Scripts npm adicionados: factory/test:factory. Lockfile e dependências da raiz não alterados. Motion opcional por versão exata no projeto gerado; declaração testada, instalação/build Motion ainda não executados. CSS/SVG/mídia local licenciada permitidos, sem obrigatoriedade de efeitos ou seções.
- Prova da Anna e seus arquivos não foram alterados. O novo prompt preserva liberdade de composição e fronteira factual, sem reproduzir a estética da Anna; equivalência de qualidade ainda não demonstrada.

## Validação desta implementação

| Verificação | Resultado |
| --- | --- |
| `npm run test:factory -- --browser` | PASS: seleção, preservação, imports, fonte/scaffold, criação simulada única, interrupção, rebuild, captura sintética 1440/390, rótulos imutáveis e hash desatualizado. Sem IA paga. |
| `npm run test:free` | PASS, compatibilidade da rota anterior. |
| Typecheck dos quatro novos módulos/teste | PASS com tsc ES2022/Bundler/allowImportingTsExtensions. |
| `npm run build` | PASS fora da restrição de leitura que impedia esbuild de carregar configuração; avisos de chunks grandes pertencem ao App legado. |
| `npm test` | Execução no sandbox parou no teste de cancelamento de subprocesso por restrição Windows; repetida fora dessa restrição, resultado final registrado abaixo. Não era chamada de IA. |
| Geração real / comparação Anna | BLOQUEADAS antes da criação; nenhuma captura criativa real foi produzida. |

## Bloqueio específico da execução real

Cliente escolhido: DNA Penal, para testar contexto criminal distinto da Anna. Execução preparada: `clients/dna-penal/runs/factory-free-20261021-01/`. Fonte preservada de execução anterior do mesmo cliente; não foi reaproveitado código/composição. Limites: uma criação, 10 minutos, 24 ferramentas, zero chamadas de imagem paga.

A checagem de autenticação falhou no ambiente restrito. A tentativa de usar as credenciais existentes com execução fora da restrição foi rejeitada pela **revisão automática de aprovação**, alegando falta de autorização explícita para transmitir o JSON privado específico do DNA Penal ao serviço externo de IA. Nenhuma criação foi iniciada, nenhuma tentativa foi contornada e não há tokens de modelo registrados. `factory.json` e BLOCKED.md na execução preservam o motivo.

Próxima ação dependente: obter autorização explícita desse payload/destino, então executar `factory generate` na mesma execução, seguido de `factory resume`; inspecionar screenshots, fatos, interações e comparar com a referência livre da Anna. Sem essa evidência, não declarar qualidade visual preservada, produção homologada, custo de geração medido ou projeto real pronto. A publicação e a integração comercial continuam fora desta implementação.

## Checkpoints desta execução

| Checkpoint | Estado | Evidência / resultado |
| --- | --- | --- |
| Git antes da alteração | Concluído | `git status --porcelain`: 238 entradas preexistentes, incluindo staged/unstaged/untracked. Preservadas; não houve reset/stage/commit. |
| Dados/seleção | Concluído | Leitura de workflow.ts e src/studio/data; seleção útil acoplada por módulo ao Puck; cautela com derivação de contatos e mídia. |
| Rota livre e baseline | Concluído | free-code.ts/lib e create.mjs/REPORT.md da prova Anna; entrada da prova difere do comando experimental padrão. Nenhuma criação foi reexecutada. |
| Build/QA/exportação | Concluído | Inspeção dos harnesses, exportador, quality, browser QA, static-export e package scripts; mecanismos reutilizáveis com contratos antigos ainda ativos. |
| Publicação/comercial | Concluído | deliveryFor exige src/site.json; reviewPilot exige piloto.json/puckData. Operação contém lock/retomada/proteção de edições; CLI antiga pode autoPublicar. Nenhum comando de publicação/doctor remoto executado. |
| Legado/dinâmicas | Concluído | Imports App, plugins Vite, import dinâmico pilot-experiment, cópia recursiva do exportador e referências em docs/package verificadas. Não classificar por imports diretos apenas. |
| Artefatos/privacidade | Concluído | Volumes e diretórios inventariados por metadados; .gitignore e entregas *-site diferenciados de caches. Sem exposição de credenciais/base completa. |
| Entregáveis | Concluído | Somente FACTORY_ARCHITECTURE.md, CLEANUP_PLAN.md e este arquivo. Conferência final de criação e preservação do status preexistente. |

## Decisões propostas

- O site livre é a entrega, sem reconversão para pacote Puck.
- Preservar normalização, executor, testes de proteção, recursos licenciados e operação comercial; adaptar suas entradas.
- Eleger uma rota livre e um QA sobre URL/build real. Não promover o prompt experimental antigo como equivalente à melhor prova.
- Arquivar builder, catálogo e experimentos paralelos somente depois de remover suas dependências da rota ativa.
- Manter fatos, revisões e edição por dados; não exigir editor visual. Gerar proposta não autoriza enviar mensagem.

## Próximos passos, em ordem

| Prioridade | Trabalho futuro | Critério de conclusão |
| --- | --- | --- |
| P0 | Preservar baseline e desacoplar seleção/dados | Rota de dados sem import Puck; testes de isolamento/fatos/paths preservados. |
| P0 | Consolidar geração livre a partir das condições da prova | Um comando, chamada limitada, logs/retomada; nenhuma receita de catálogo ou overwrite manual. |
| P0 | QA livre e pacote independente | Capturas inicial/final separadas, revisão visual concreta, interações e build fora do workspace. |
| P1 | Adaptar publicação e proposta | Entrega livre aceita; retomada e proteção de edições testadas; link real antes de mensagem pronta. |
| P1 | Atualizar comandos/instruções e separar legado | Fluxo padrão Factory documentado; testes compartilhados e legado identificáveis. |
| P2 | Arquivar closure antigo e selecionar regeneráveis | Dependências/referências resolvidas, evidências retidas; exclusões em escopo posterior. |

Não existe ainda validação de escala, ganho de conversão comercial ou deploy da nova rota. Os resultados da prova Anna são evidência anterior, não testes executados nesta auditoria. Nesta rodada a validação é documental: caminhos/funções conferidos no código, documentos criados e Git preservado. Não foram rodados npm test/build, pois nenhum código ou configuração foi alterado.

Maiores fontes de complexidade: seleção que arrasta editor; exportação/publicação que assumem documento Puck; múltiplos contratos/planners e CLIs sobrepostos; instruções operacionais com objetivos históricos concorrentes. O inventário detalhado e as condições de retirada estão em CLEANUP_PLAN.md. A arquitetura-alvo e o fluxo mínimo estão em FACTORY_ARCHITECTURE.md.
