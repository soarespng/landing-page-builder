# Arquitetura ativa

```text
clients/_inputs/ ──> scripts/factory.ts ──> clients/<cliente>/runs/<run>/site
                                                │
config/gallery.json ────────────────────────────┼──> scripts/gallery.ts ──> central-staging/
exports/central-sete-acabamento-20261221-v2/ ───┘                              │
                                                                           deploy manual autorizado
```

- `scripts/` e `src/studio/data/`: geração, validação e núcleo factual.
- `clients/`: fontes privadas, runs, auditoria e CRM; não é publicado.
- `config/gallery.json`: único registro de quais slugs compõem a central e quais aparecem no portfólio.
- `exports/central-sete-acabamento-20261221-v2/`: artefato de referência recuperável da central que funcionou; suas cópias anteriores são históricas, não outra pipeline.
- `central-staging/`: saída descartável/reproduzível de composição; contém landing na raiz, demos isoladas nos slugs e cabeçalhos `noindex`.
- `archive/` e `recovery/`: retenção, fora da operação ativa.

Uma demo pode ter fonte, run e export preservados mesmo quando não estiver no registro ativo. A composição copia somente arquivos públicos estáticos e recusa links simbólicos; configurações locais e arquivos privados não entram no staging.
