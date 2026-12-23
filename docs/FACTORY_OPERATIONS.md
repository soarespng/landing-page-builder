# Operação da Factory

## Caminho único

1. Mantenha o cadastro privado em `clients/_inputs/` e gere ou recompile a run pelo comando `pnpm factory -- ...` aplicável ao contrato da run.
2. Execute `pnpm build` e os testes/QA pertinentes à alteração.
3. Registre ou atualize a demonstração ativa em `config/gallery.json`. Cada entrada associa um slug público a um build estático identificável; removê-la desse arquivo a desativa na próxima composição, sem apagar a fonte.
4. Rode `pnpm gallery:compose` para criar `central-staging/` e `pnpm gallery:validate` para verificar a seleção.
5. Revise visualmente desktop e mobile, dados, contatos, mídia, mapa, links e console. O QA técnico não aprova conteúdo, publicidade profissional ou publicação.
6. Com autorização humana explícita para a versão, rode `pnpm gallery:deploy -- --dry-run` e então `pnpm gallery:deploy -- --confirm`. O comando reconfere staging, projeto e manifesto antes de chamar a Vercel e informa a URL retornada.

## Comandos

```powershell
pnpm factory -- <comando-da-factory>
pnpm gallery:compose
pnpm gallery:validate
pnpm build
pnpm test
pnpm gallery:deploy -- --dry-run
pnpm gallery:deploy -- --confirm
```

O projeto Vercel consolidado é `landing-page-gallery`, na equipe `soarees-projects`, com a landing comercial na raiz e demos em subdiretórios. Não crie projeto, subdomínio ou DNS durante esta operação. Use somente o dry-run como teste.

## Recuperação e retenção

`exports/central-sete-acabamento-20261221-v2/` é a referência local da central funcional. Antes de limpeza ou migração, crie um snapshot em `recovery/<data>-<motivo>/`, com patch/inventário, e mova material de classificação incerta para recuperação antes de excluir. `recovery/`, `exports/` e `clients/` são privados/ignorados pelo Git; não inclua-os em artefatos públicos.

Não apague fontes, runs, licenças, backups, exports `*-site` ou evidência final sem autorização explícita. Não envie mensagens nem presuma confirmação de WhatsApp.
