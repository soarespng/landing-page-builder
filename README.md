# Landing Page Factory

## Referências integradas à geração

Acervo persistente com busca e recuperação obrigatória nos novos projetos; direção original, trace e crítica regional vinculados à versão. [Catálogo](docs/VISUAL_REFERENCE_CATALOG.md) · [Motor](docs/ART_DIRECTION_ENGINE.md) · [QA dos três checkpoints](docs/VISUAL_QA_REPORT.md).

## Geração visual primeiro — 04/11/2026

Novos projetos priorizam geração visual livre em React/TypeScript/CSS/SVG. JSON continua entrada factual e opção de conteúdo, sem arquivo content.json, schema de edição ou preparação para editor obrigatórios. Puck permanece arquivado. Direção antes do código; QA técnico não concede aprovação estética, profissional ou comercial.

[Arquitetura de geração](docs/GENERATION_ARCHITECTURE.md) · [Direção de arte](docs/ART_DIRECTION_REPORT.md) · [Aceite visual](docs/VISUAL_ACCEPTANCE.md).

Ferramenta interna especializada em sites para advogados e escritórios de advocacia brasileiros: JSON e briefing profissional → React/CSS livre → QA real → revisão profissional/comercial → preview autorizado. Edição em JSON/React/CSS, sem editor visual na aplicação principal.

[Especialização jurídica](docs/LEGAL_FACTORY_ARCHITECTURE.md) · [Conteúdo e publicidade profissional](docs/LEGAL_CONTENT_GUIDELINES.md) · [Qualidade visual](docs/VISUAL_QUALITY_REPORT.md) · [Aceite](docs/FACTORY_ACCEPTANCE.md)

[Operação, comandos e limites](docs/FACTORY_OPERATIONS.md) · [Arquitetura](docs/FACTORY_ARCHITECTURE.md) · [Checkpoints](docs/FACTORY_PROGRESS.md)

Use `corepack pnpm install --frozen-lockfile`, `npm run build` e `npm test`. A raiz contém CLIs; o preview roda por projeto com `npm run factory -- preview --client CLIENTE --run EXECUCAO`. Novos dados privados ficam em clients/. Clientes, exports, design-system e arquivo anteriores saíram do projeto em 10/11/2026; acervo visual e dataset foram mantidos.

QA local e testes de exportação/deploy com mocks não comprovam publicação real ou qualidade visual. Não há envio comercial automático. A nova CLI ainda requer homologação de criação/deploy reais conforme o checkpoint.
