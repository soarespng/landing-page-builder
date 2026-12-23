# Landing Page Factory — instruções permanentes

Leia `PRODUCT.md`, `docs/FACTORY_OPERATIONS.md` e `docs/FACTORY_ARCHITECTURE.md` antes de alterar a Factory. Para uma página de cliente, leia também `DESIGN.md` e a fonte daquele cliente. `archive/`, `recovery/`, exports antigos e relatórios históricos não descrevem o fluxo ativo.

## Produto e dados

A Jurisatto produz demonstrações comerciais personalizadas: dados factuais → React/CSS livre → QA → preview/proposta. Uma demonstração não é o site oficial, contratação ou endosso do escritório. Mantenha aviso discreto de demonstração e `noindex`.

Não invente serviços efetivos, credenciais, OAB, equipe, experiência, instalações, resultados, avaliações, contatos ou autorização. Preserve fonte dos fatos, autoria de avaliações e licença/atribuição de mídia. Imagens contextuais não representam pessoas ou instalações reais. Não use imagens de Maps, Street View ou avatares como mídia do cliente.

WhatsApp somente é ativo quando confirmado. Não crie número, não envie mensagens e não use `tel:`. Google Maps pode ser incorporado quando a localização tiver evidência; endereço e rota devem continuar úteis. Contatos, propostas, CRM, fontes e evidências ficam privados em `clients/`.

## Estrutura e operação

- `scripts/` contém a Factory e QA; `src/studio/data/` é o núcleo factual.
- `clients/` contém entradas e runs privadas; nunca é artefato público.
- `config/gallery.json` é o único registro de demos ativas e seus slugs.
- `exports/central-sete-acabamento-20261221-v2/` é a referência estática recuperável da central funcional até uma substituição validada.
- `central-staging/` é gerado por `pnpm gallery:compose`, não é fonte.

Use `pnpm` e mantenha `pnpm-lock.yaml`. Antes de mudar, confira `git status`; preserve trabalho existente. Leia e grave texto em UTF-8. Não use `Get-Content -Raw` sem `-Encoding UTF8` para manipular texto.

Os comandos correntes são `pnpm factory -- ...`, `pnpm gallery:compose`, `pnpm gallery:validate`, `pnpm build` e `pnpm test`. A composição não autoriza publicação. `pnpm gallery:deploy -- --dry-run` não publica; `pnpm gallery:deploy -- --confirm` exige autorização específica do operador e publica somente o staging validado no projeto configurado.

## Segurança e qualidade

Faça mudanças incrementais. Preserve material único e alterações locais; antes de mover/limpar, crie um snapshot e registre o que foi movido. Não apague fontes de cliente, exports `*-site`, credenciais, backups ou evidências sem autorização explícita. Não altere histórico Git para “limpar” o repositório.

Para mudanças de UI, verifique desktop, mobile, links, assets, console e overflow. Build/testes aprovados não equivalem a aprovação profissional, comercial ou de publicação. Não introduza SaaS, banco de dados, microsserviços, Puck ou um editor sem um novo pedido.
