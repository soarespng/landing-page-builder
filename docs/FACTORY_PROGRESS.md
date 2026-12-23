# Estado da Factory

O fluxo ativo é documentado em [operações](FACTORY_OPERATIONS.md) e [arquitetura](FACTORY_ARCHITECTURE.md). A central selecionada contém landing comercial na raiz e 12 demonstrações nos respectivos slugs; a composição e o QA local são reprodutíveis.

Verificações locais cobrem build TypeScript, geração, dados, QA browser, contratos de mídia/contato/mapa e composição da central. Elas não concedem aprovação profissional, comercial, de conteúdo ou de publicação.

O projeto Vercel configurado é `landing-page-gallery`. O deploy exige composição e validação atuais, verificação do projeto, e `pnpm gallery:deploy -- --confirm`; o dry-run não publica. Fontes de clientes, runs, exports `*-site` e a referência da central permanecem privados. Histórico removido da operação ativa está em `recovery/`.
