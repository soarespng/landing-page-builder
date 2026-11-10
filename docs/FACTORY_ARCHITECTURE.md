# Landing Page Factory — arquitetura ativa

## Motor de referências — 04/11/2026

Novos prepare e lotes consultam obrigatoriamente o acervo visual persistente antes de planejar. ReferenceRepository/recuperação contextual/briefing de direção/GenerationTrace/validação de uso integram o fluxo React livre; não restauram catálogo de páginas ou editor. Fonte inacessível, captura alterada ou recuperação insuficiente interrompem a preparação. Execuções anteriores preservam contratos. [Motor](ART_DIRECTION_ENGINE.md), [acervo](VISUAL_REFERENCE_CATALOG.md), [variação](VISUAL_VARIATION_STRATEGY.md) e [QA](VISUAL_QA_REPORT.md).

## Atualização vigente — 04/11/2026

Novos projetos priorizam geração visual livre em React/TypeScript/CSS/SVG. JSON continua entrada factual e opção de conteúdo, sem arquivo content.json, schema de edição ou preparação para editor obrigatórios. Puck permanece arquivado. Direção antes do código; QA técnico não concede aprovação estética, profissional ou comercial. scripts/lib/visual-assets.ts cuida da ingestão opcional com proveniência; o manifesto privado participa de integridade e snapshots. Mapa próprio é permitido, com pintura observada e endereço/rota alternativos. [Detalhes](GENERATION_ARCHITECTURE.md).

Atualização de 03/11/2026: fluxo especializado em advocacia. Briefing rastreável, contextos jurídicos e bloqueios de revisão profissional em [LEGAL_FACTORY_ARCHITECTURE.md](LEGAL_FACTORY_ARCHITECTURE.md). O núcleo factual continua neutro; nenhum template por área ou restauração do Puck. A consolidação anterior abaixo permanece como histórico de evolução.

Consolidada em 21/10/2026. Operação única em [FACTORY_OPERATIONS.md](FACTORY_OPERATIONS.md), evidências e limites em [FACTORY_PROGRESS.md](FACTORY_PROGRESS.md). O diagnóstico anterior está preservado em archive/legacy-builder/worktree/docs/FACTORY_ARCHITECTURE.md.

## Fluxo e responsabilidades

Registro único → seleção/normalização factual → direção e React/CSS livre → build do site → QA desktop/mobile → revisão e correção limitada → exportação e preview autorizado → proposta e acompanhamento manual.

- `src/studio/data/`: cinco módulos neutros mantidos no caminho original para não migrar imports sem necessidade: business-schema, safe-values, normalize-business, business-briefing e select-client. O nome da pasta é histórico; não há runtime Studio ativo.
- `scripts/lib/factory.ts`, `free-site.ts`, `pilot-process.mjs`: preparação, scaffold independente, geração única, logs, snapshots, limites e build. O nome pilot-process permanece porque o executor é neutro e também é referenciado por evidências históricas.
- `scripts/lib/factory-qa.ts`: renderização Vite e Playwright, capturas 1440/390 e defeitos funcionais; não concede aprovação estética.
- `scripts/lib/art-direction.ts`: direção estruturada e revisão de arte vinculada à fonte e às capturas 1440/768/390. Validação de formato não julga estética; avaliação declarada por agente/humano registra evidências e limitações. Novas execuções exigem direção antes do build e arte aprovada antes da aprovação/exportação de lote; execuções antigas preservam seu contrato.
- `scripts/lib/factory-batch.ts`: fila local, concorrência, reservas, retomada, revisão vinculada ao hash, correção, exportação e autorização de preview.
- `scripts/lib/secret-scan.ts`: assinaturas de credenciais compartilhadas pela exportação e checagem do payload; diagnóstico sem valores. `free-site.ts` também centraliza o contrato obrigatório de conteúdo JSON. `scripts/fixtures/LocationMap.tsx` é uma fonte independente copiada para o site, com endereço/rota, timeout e nova tentativa; não cria catálogo nem runtime adicional.
- `scripts/lib/deploy-cli.mjs`: descoberta de executável e interpretação de URL, extraídas sem carregar a pipeline Puck. Publicação somente preview; sem domínio/produção automática.
- `scripts/lib/factory-commercial.ts`, `site-tracking.mjs`: CRM mínimo, pesquisa/propostas, bloqueios de contato e leitura do acompanhamento anterior. Não há envio automático.

Três entradas: factory.ts, factory-batch.ts e factory-commercial.ts. Sem aplicativo Vite, catálogo, planner, resolver ou editor na raiz. O projeto gerado é a entrega; não se converte para Puck.

## Estrutura

```text
scripts/                   CLIs, biblioteca e testes Factory
src/studio/data/           núcleo factual (cinco módulos)
public/fonts/              fontes locais opcionais e licenças
clients/                   privado: execuções, evidências, CRM, backups
archive/legacy-builder/    código/documentos históricos com manifest e restauração
docs/FACTORY_OPERATIONS.md comandos vigentes
```

O build da raiz executa TypeScript sobre scripts e núcleo factual. Os sites continuam com React/TypeScript/Vite e builds próprios, testados pelas suites da Factory. npm test não carrega o arquivo histórico; testes de dados, preservação, QA, exportação, mocks de deploy e CRM continuam ativos.

## Dependências e preservação

Ativas: React/React DOM para construção dos projetos, Vite, TypeScript, tsx, Playwright e tipos Node/React. Puck, lucide-react e plugin-react do aplicativo antigo não possuem consumidores na execução atual e foram removidos do package/lockfile da raiz. O package/lockfile anterior permanece no arquivo.

Os originais da Anna, dados, credenciais, backups únicos, exports, screenshots e logs não foram excluídos. O histórico possui 278 arquivos movidos reversivelmente e 44 snapshots. Instruções antigas do builder não são contratos da Factory. Skills externas/licenças e papéis locais foram preservados; AGENTS.md restringe o uso de instruções históricas.

## Limites comprovados

Testes locais e mocks aprovados não homologam deploy real, custo monetário, autorização comercial ou ganho visual generalizado. A nova criação real segue pendente do bloqueio registrado. Novas cópias dos dois sites da Anna mostram fallback de endereço/rota quando o embed não responde; tiles externos permanecem não homologados. Nenhuma dessas lacunas foi mascarada pela limpeza. Publicar e contatar continuam dependentes de aprovação específica, fora desta execução.
