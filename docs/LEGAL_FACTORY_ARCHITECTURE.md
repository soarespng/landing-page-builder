# Factory especializada em advocacia

Direção vigente em 03/11/2026. Ferramenta interna; sem SaaS, editor Puck, catálogo ou templates por área. React/CSS livre e conteúdo JSON preservam a decisão expressa do usuário. Documentos históricos não reativam o editor.

## Diagnóstico que orientou a mudança

O fluxo anterior protegia a fonte, mas não organizava uma apresentação profissional verificável: categorias, posts educativos e lacunas conviviam no mesmo inventário. A instrução de tornar uma página memorável podia priorizar um experimento gráfico; a instrução de encurtar conteúdo escasso não resolvia a ausência de biografia e serviços. Recursos SVG e testes técnicos eram evidência de execução, insuficientes para provar credibilidade. Os estudos anteriores são preservados, não convertidos em modelos jurídicos.

## Caminho ativo

1. Selecionar um único registro; confirmar escopo jurídico. Preservar entrada.json.
2. Organizar briefing factual e LEGAL-BRIEF.json. Complemento opcional com evidências atribuídas, estado declarado/confirmado e responsável/data para confirmação. O software verifica formato, não a autenticidade da declaração.
3. Consultar dez contextos jurídicos de descoberta. Perguntas e tópicos não se tornam serviços automaticamente.
4. Materializar ART-DIRECTION.json e semantic-plan.md antes do React. A profissão, o público e os dados confirmados orientam fotografia, composição, linguagem e ordem; não há sequência obrigatória.
5. Criar React/CSS independente e conteúdo JSON. Não substituir informações profissionais por slogans; omitir lacunas do corpo público e registrá-las privadamente.
6. Build, QA real em 1440/768/390, triagem de texto renderizado, revisão visual das capturas e revisão profissional contextual.
7. Aprovação comercial, exportação estática e eventual preview com autorização específica. Nenhuma mensagem automática.

## Responsabilidades incrementais

- scripts/lib/legal-factory.ts: evidências e briefing, dez contextos, política versionada com fontes oficiais, triagem heurística e registro imutável de revisão profissional.
- scripts/lib/factory.ts: prepara sidecar jurídico, protege sua integridade, inclui-o no hash e nos snapshots, especializa o prompt. Execuções antigas mantêm o contrato anterior; nenhuma migração silenciosa.
- scripts/lib/factory-qa.ts: sinaliza riscos no texto efetivamente renderizado, separados de erros técnicos. QA PASS não significa publicidade aprovada.
- scripts/lib/factory-batch.ts: exige revisão visual e jurídica atual nas novas execuções antes de aprovação/exportação. Preserva mecanismos de privacidade, credenciais, orçamento e autorização.
- scripts/lib/factory-commercial.ts: novos registros no fluxo comercial precisam de indício explícito de advocacia. CRM anterior e opt-outs permanecem intactos.

## Dados e revisão

O complemento usa version:1, businessId correspondente, fields, areas, services, credentials e media. Cada evidência contém value, source, status. Confirmações exigem confirmedBy e confirmedAt válidos. fields admite professionalName, region, audience, bio, registration, positioning, visualPreferences, primaryAction, contact e attendance. Cada área tem key do contexto jurídico. Mídia exige path, kind, license e permission; esses campos não substituem a checagem real do asset e de sua autorização.

Ausência de inscrição, serviços ou identificação confirmados bloqueia a liberação, sem inventar valores. Fotos e credenciais não são obrigatórias para rascunho e nunca são preenchidas automaticamente. Perfis synthetic:true são proibidos na liberação comercial como profissionais reais. Confirmar um dado de fixture não verifica a existência de um profissional.

legal-review registra id, hash da versão, briefHash, policyVersion, reviewer, role responsible-professional, inspected, sourceCurrencyChecked, decision, findings e limitations. Declaração não é autenticação de identidade nem parecer jurídico. Não produzir esse registro em nome de um humano. Alterações na fonte, briefing, direção ou site invalidam a aprovação por hash; política nova exige revisão de vigência.

## Operação

```powershell
npm run factory -- prepare --client cliente --run identificador-unico --input clients/cliente/entrada.json --professional-brief clients/cliente/professional-input.json
npm run factory -- legal-review --client cliente --run identificador-unico --review clients/cliente/revisao-profissional.json
```

Sem complemento, apenas um rascunho com pendências privadas é preparado. generate continua uma chamada externa limitada e depende de autorização/orçamento próprios; não é usado como teste de código. Os estudos de aceitação desta rodada têm autoria assistida local e não homologam a geração autônoma pela CLI.

Veja [LEGAL_CONTENT_GUIDELINES.md](LEGAL_CONTENT_GUIDELINES.md), [VISUAL_QUALITY_REPORT.md](VISUAL_QUALITY_REPORT.md) e [FACTORY_ACCEPTANCE.md](FACTORY_ACCEPTANCE.md).
