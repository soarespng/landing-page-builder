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
