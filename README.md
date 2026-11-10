# Atelier Jurídico — landing-page-builder

Ferramenta interna de criação de pilotos e sites de advocacia com React, Vite, TypeScript e Puck.

- [Plano do produto](docs/PLANO_PRODUTO_SITES_ADVOCACIA.md)
- [Ordem de execução e critérios de aceite](docs/PLANO_EXECUCAO.md)
- [Como usar skills e agentes](docs/FLUXO_AGENTES.md)
- [Contexto comercial](PRODUCT.md) e [critérios visuais](DESIGN.md)
- [Materiais dos clientes](clients/README.md)
- [Arquitetura existente](docs/ARCHITECTURE.md)

## Desenvolvimento

Use Node.js com suporte a `--experimental-strip-types`. A instalação foi validada com Node 24.15.0 e pnpm 10.34.5. O comando abaixo funciona sem instalar pnpm globalmente; o lockfile do projeto é `pnpm-lock.yaml`.

```sh
npx --yes pnpm@10.34.5 install --frozen-lockfile
npm run dev
npm test
npm run build
```

`?studio=1` abre o Puck; `?studio=legacy` mantém funções da migração. Consulte o plano para limitações de edição e exportação ainda pendentes.

## Produzir um piloto

Use `npm run pilot -- run --input caminho/cliente.json --client nome-do-cliente` após autenticar o Codex CLI. Veja [pipeline pelo terminal](docs/PIPELINE_TERMINAL.md) para preparação, retomada e abertura no Puck.

Disponibilize os dados em `clients/<id>/` e peça ao agente para seguir `$piloto-advocacia`. As quatro skills externas ficam instaladas no projeto, com versões fixadas. Não é necessário baixá-las novamente a cada sessão.

## Organização

`src/` contém a aplicação; `public/`, os assets existentes; `scripts/`, as verificações; `exports/*-site/`, projetos independentes já exportados. Relatórios antigos e modelos continuam como referência durante a migração.

Dependências, builds, capturas geradas e dados novos de clientes ficam fora do versionamento. Arquivos retirados do índice permanecem locais; a limpeza não reescreve o histórico Git.
