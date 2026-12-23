# Correção incremental do pipeline — 10/11/2026

## Checkpoint 1: diagnóstico antes das mudanças

Baseline: `npm run build` e `npm test` PASS. Git já contém alterações staged, unstaged e arquivos novos da evolução/limpeza anterior; índice e histórico permanecem intocados.

Fluxo real: `prepareFactory` seleciona um registro, normaliza fatos, cria briefing jurídico/semântico, recupera referências verificadas e protege os pacotes por hash. `factoryPrompt` monta texto determinístico; `generateFactory` invoca uma criação isolada pela CLI. `buildFactory` valida contratos/imports/fontes, compila e constrói. `qaFactory` abre navegador real, exercita controles e captura abertura/página inteira em 1440/768/390. Crítica de referências, revisão de arte e revisão profissional são registros externos vinculados aos hashes. Lotes importam uma correção, reconstroem/reavaliam e exigem aprovações antes do preview. Não há avaliação estética automática.

Gargalos comprovados:

- O prompt repete proibições estéticas e pede briefing, direção, copy e imagens em documentos redundantes, sem consumidores obrigatórios. `semantic-plan.md` e `factual-review.md` continuam úteis à análise jurídica; os validadores não os usam como certificação.
- Direção registra decisões, mas não discrimina proporções/alinhamentos/recortes por região. Trace valida declarações e técnicas; não exige como conferir sua aplicação na captura.
- `visualHistory` registra cliente/caminho e descrições livres, enriquecidas por geometria do QA. Não é memória abstrata segura para apresentar ao planejador. Build registra histórico antes de QA.
- Crítica regional confere seis hashes e observações, mas não confronta cada decisão do trace com o resultado. Não existe pacote de revisão com capturas e arquivos pertinentes pronto para o revisor.
- Lote tem uma correção importada e revalidação. CLI individual não possui refinamento localizado vinculado aos achados. A CLI não deve iniciar revisão ou correção paga implicitamente.
- Criação tem 1 tentativa, 1–15 minutos e 1–40 ferramentas (padrões 10/24), sem teto monetário ou de tokens verificável. Typecheck tem timeout de 120s; Vite e QA precisam de orçamento de etapa. Contagem de ferramentas não limita quantos arquivos uma chamada pode gravar.

Mudanças mínimas: contratos adicionais identificados por `pipelineVersion:2` somente em novas execuções; memória com vocabulário fechado sem identidades; prompt positivo com decisões espaciais; pacote pós-QA de revisão e comparação por decisão; refinamento importado por arquivos vinculados a achados, snapshots e limite configurável; tempos separados para build/QA. Contratos antigos permanecem legíveis. Nenhuma geração paga ou página de cliente manual será usada como teste.

Os registros de revisão comprovam integridade e declaração de inspeção, não autenticam percepção humana nem aprovam estética pelo preenchimento. A comprovação técnica usa fixture sintética renderizada em navegador real; aprovação comercial segue humana.

## Checkpoint 2: implementação e contratos

`factoryPrompt()` conserva o caminho anterior para execuções sem pipelineVersion:2. Novas execuções priorizam criação positiva da página inteira, decisões espaciais por região e cinco documentos do gerador: direção, trace, resultados, planejamento semântico e revisão factual. Os quatro documentos redundantes deixam de ser solicitados. LEGAL_PROMPT, origem de contatos, licenciamento, omissão de reviews, demonstração/noindex e aprovações humanas continuam obrigatórios. Puck não retorna ao runtime.

ART-DIRECTION v1 recebe composition.regions com distribuição, proporções, alinhamentos, camadas/recortes, relação texto/imagem, transição, recorrência e verificação. Trace v1 recebe IDs de decisão, spatialApplication, transformation, verification, compositionSignature e reuseReason quando a composição se repete. São campos exigidos apenas pelo pipeline v2, preservando os consumidores anteriores. IDs/técnicas/URLs/hash continuam validados. Forma válida não significa aplicação visual comprovada.

GENERATION-HISTORY.json é criado automaticamente antes do planejamento. A persistência privada usa chaves opacas por execução e valores de vocabulário fechado, sem descrever layouts reproduzíveis. Só gerações concluídas e QA PASS entram; refinamento substitui o registro da mesma execução. Histórico identificado antigo não é migrado ou repassado. Repetição de três características de composição exige explicação, nunca rejeição automática.

## Checkpoint 3: revisão, refinamento e evidência

QA preserva seis PNGs reais (1440/768/390, abertura e página inteira), hashes e dimensões. Após PASS cria pacote imutável com direção, trace, fonte das referências e implementação. visualReviewInputs fornece bytes reais das capturas e código ao revisor escolhido. A crítica v2 deve confrontar todas as decisões do trace e todas as regiões planejadas, além da cobertura regional de imagens, gráficos, contato, mapa, footer e responsividade. Omissões precisam de justificativa. Divergência gera achado com ação e arquivos; ship não é aprovação humana.

refinement-prepare produz plano/prompt localizado. refine aceita apenas arquivos existentes vinculados aos achados, faz snapshot anterior, consome a tentativa e importa o patch. Build, QA e revisão são refeitos com novos hashes. refine-resume revalida falhas sem reaplicar patch nem chamar modelo. Lotes v2 usam o mesmo mecanismo; contratos legados permanecem com sua correção anterior. Há lock individual e limite de 0–3 rodadas (padrão 1), 1–20 arquivos por patch (padrão 8) e limite posterior de arquivos do site (padrão 64). Nenhum refinamento pago automático foi adicionado.

Build usa subprocessos TypeScript/Vite com deadline compartilhado. QA encerra navegador por timer e guarda estado parcial. Revisão externa tem orçamento separado de sessão declarada; o software não pode autenticar quanto tempo o agente externo trabalhou. Planejamento continua dentro da chamada única de geração, evitando outra chamada paga só para documentação.

### Testes e problemas corrigidos

Baseline e regressão: build, suites de dados/jurídico/referências/geração/arte/segredos/lote/comercial/estrutura. A nova suite test:pipeline renderiza fixture sintética em navegador real, entrega seis buffers PNG ao leitor de revisão, testa alterações em pacotes/capturas, comparações incompletas/divergentes, histórico persistente sem PII, patch limitado por achados integrado ao lote, preservação de React/fonte/direção, limite de rodadas/arquivos/ferramentas, deadline de subprocesso, retomada de revalidação e leitura de contrato antigo. test:browser verifica também disclosures, desatualização e fallback/retry de mapa com frames sintéticos.

Durante a integração foram corrigidos: criação duplicada do pacote após refine; preservação do modo legacy-json; marcação explícita de fixtures legadas nos testes; cobertura institutional que já era exigida pelo contrato anterior; validação das fontes recuperadas ao preparar revisão; estado needs-review-packet quando a preparação falha após QA técnico. Nenhuma falha foi convertida em aprovação estética.

### Arquivos envolvidos

- Gerador/orquestração: scripts/lib/factory.ts, scripts/factory.ts, scripts/lib/factory-qa.ts, scripts/lib/factory-batch.ts.
- Contratos/revisão: scripts/lib/visual-references.ts, scripts/lib/art-direction.ts, scripts/lib/pipeline-contract.ts, scripts/lib/visual-review-contract.ts, scripts/lib/factory-review.ts.
- Memória: scripts/lib/generation-history.ts.
- Regressão: scripts/factory-pipeline.test.ts, scripts/fixtures/reference-fixture.ts, scripts/factory-art.test.ts, scripts/factory-references.test.ts, scripts/factory-blockers.test.ts, scripts/factory-batch.test.ts e package.json.
- Operação e entrega: docs/FACTORY_OPERATIONS.md e este relatório. Sem dependências novas nem alteração necessária de lockfile.

### Exemplo gerado pela função

Prompt v2: clients/josue-louzeiro/runs/prompt-v2-20261110-01/creation-prompt.md. Criado por prepare + prompt da CLI com a mesma entrada privada da execução anterior; esta não foi alterada. Estado prepared / generation.not-started. Não há site de cliente criado manualmente nem geração externa usada para simular o motor.

### Limitações restantes

Não houve criação paga real, julgamento comercial ou demonstração de melhora estética em um novo cliente. As críticas de teste são declarações sintéticas claramente identificadas; exercitam integridade, não percepção de um agente. Foram inspecionadas capturas desktop/mobile da fixture e a alteração localizada de padding, sem aprovação de design. A Factory fornece os insumos e valida registros; a inspeção visual efetiva continua uma ação explícita de agente/operador, sem serviço de visão automático nem prova de identidade humana.

Não há teto monetário/token verificável na CLI. Limites de tempo/ferramentas e chamadas únicas reduzem exposição, mas não garantem fatura. Limite de arquivos é aferido após escrita, não quota de disco. Inicialização do servidor de preview não é certificada como cancelável. Campos de sessão de revisão são declarados, não medição de um agente externo. A edição React pode mudar texto: o software não certifica preservação semântica ou conformidade jurídica; revisão profissional e autorização por versão continuam indispensáveis. Os padrões 10min/24 ferramentas ainda não foram calibrados com geração criativa real autorizada.

## Resultado verificado

- `npm run build`: PASS.
- `npm test`: PASS, incluindo nova integração real de navegador.
- `npm run test:browser`: PASS, incluindo fallback e retry de mapa sintético.
- Depois da proteção adicional de content.ts/JS contra patch visual, `test:pipeline` e `test:structure` repetidos: PASS.
- `git diff --check`: PASS; nenhum stage, commit, reset, deploy ou serviço pago executado por esta tarefa.

[Evidências privadas da integração](../clients/_pipeline-validation/pipeline-v2-20261110/EVIDENCE.json): seis capturas iniciais, seis após patch, seis após retomada, relatórios, pacotes de revisão e snapshots. São cópias estáticas de uma fixture, não um site/cliente homologado. Caminhos absolutos de proveniência nos manifestos apontam ao sandbox temporário original; reproduzir com `npm run test:pipeline`, não tratar a cópia de evidência como execução portátil. A inspeção pontual das capturas confirmou a fixture e o padding alterado; nenhum relatório sintético foi usado como aprovação de arte real. Uma criação simulada na execução principal, zero chamadas reais de modelo, imagegen, publicação ou contato.
