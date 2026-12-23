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

## Lite para um cliente

Com o Codex autenticado via ChatGPT, defina `FACTORY_CODEX_MODEL` com um modelo habilitado na conta. Uma entrada com um único cadastro dispensa `--client`, `--run` e `--business-id`. A CLI devolve o slug e o ID único da run. Para uma base com vários cadastros, informe `--business-id` com o ID normalizado, normalmente o Place ID.

Depois de confirmar o canal com o responsável, informe o número ou link em `confirmedWhatsapp` no cadastro ou em `--confirm-whatsapp`. Um briefing profissional também pode registrar a confirmação explícita no campo `contact`. Telefone cadastral e link público ficam como candidatos. As fontes das declarações de atuação ficam no registro privado e a autorização de publicação é independente.

```powershell
pnpm factory -- lite --input clients/_inputs/cliente.json --authorize-ai yes --authorize-direction yes --max-reported-tokens 40000 --install yes
pnpm factory -- status --client cliente --run demo-01
Get-Content -Encoding UTF8 clients/cliente/runs/demo-01/creation.jsonl -Tail 10 -Wait
pnpm factory -- preview --client cliente --run demo-01
pnpm factory -- performance-report --client cliente --run demo-01
```

Novas runs Lite e novos lotes usam Studio. A direção e a implementação exigem autorizações separadas. Use ambas também no batch. Runs e lotes históricos mantêm o contrato gravado. A segunda chamada entrega o código e `LITE-COMMERCIAL-PLAN.json` no diretório privado da run. O QA verifica se o plano está presente nas runs que o exigem e registra pendências de cadastro em `pendingInputs`. Evidência do mapa exige tiles decodificados e captura no navegador. Testes com rede interceptada são identificados como simulação.

Para revalidar código existente, execute `pnpm factory -- lite --client cliente --run demo-01 --install yes`. Em uma run interrompida sem App nem CSS, acrescente `--recover-response yes` para importar uma resposta estruturada completa preservada. Arquivos existentes exigem revisão e correção local. A conta pode rejeitar um modelo apenas ao receber a primeira solicitação. Nesse caso a tentativa fica registrada e uma nova criação exige outro ID.

## Lite Studio padrão

Use um cadastro novo em `clients/_inputs/piloto.json` e um modelo habilitado. A preparação sem autorização termina em `prepared`. Só execute o exemplo abaixo quando as duas chamadas estiverem autorizadas.

```powershell
$env:FACTORY_CODEX_MODEL='gpt-6-astra'
$env:FACTORY_CODEX_REASONING_EFFORT='medium'
$id='studio-'+[guid]::NewGuid().ToString()
corepack pnpm factory -- lite --client piloto-studio --run $id --input clients/_inputs/piloto.json --authorize-ai yes --authorize-direction yes --max-agent-calls 2 --max-reported-tokens 40000 --install yes
$r="clients/piloto-studio/runs/$id"
```

`FACTORY_DIRECTION_MODEL` e `FACTORY_DIRECTION_REASONING_EFFORT` permitem ajustar só a concepção. Cada etapa tem o timeout de Lite e uma tentativa. Os limites observados são 42,5% para direção e o restante para implementação. A CLI pode reportar tokens somente ao fim da chamada. Não há garantia de teto faturado. A seleção local de repertório não usa inferência. Texto e pranchas enviados entram no contexto de cada chamada.

- Veja `ASSET-PLAN.json` para seleção, recusas e limitação de acervo. `REFERENCE-PACKET.json` contém origem, permissões e técnicas.
- Confira `direction-prompt.md`, `direction-visual/index.json` e `direction-result.json`. O [schema](../scripts/lib/lite-studio.ts) exige vínculo com o cadastro, justificativa, decisões de design e caminhos de mídia. Rejeição preserva a resposta e impede a segunda chamada.
- Confira o material efetivo da implementação em `creation-prompt.md`, `creation-visual/index.json` e `creation-result.json`. O plano comercial continua separado.
- Leia `PERFORMANCE-SUMMARY.json` para uso agregado e etapas `art-direction` e `generation`. Use o caminho `qa.report` do manifesto para localizar capturas e resultados. Confira os detalhes do mapa e a captura integral em cada largura. `configured-test` indica ambiente instrumentado. A verificação de pixels detecta superfícies vazias, sem confirmar endereço ou marcador.
- Compare resultados com as evidências históricas. Revise conceito, identidade, profundidade institucional, originalidade e navegação em desktop e mobile. A revisão humana e a autorização de publicação continuam pendentes.

```powershell
Get-Content "$r/direction-result.json","$r/PERFORMANCE-REPORT.md" -Encoding UTF8
$m=Get-Content "$r/factory.json" -Raw -Encoding UTF8 | ConvertFrom-Json
if($m.qa.report){Get-Content "$r/$($m.qa.report)" -Raw -Encoding UTF8 | ConvertFrom-Json | Select-Object result,captureSource,productFindings}
corepack pnpm factory -- preview --client piloto-studio --run $id --port 4200
```

## Recuperação e retenção

`exports/central-sete-acabamento-20261221-v2/` é a referência local da central funcional. Antes de limpeza ou migração, crie um snapshot em `recovery/<data>-<motivo>/`, com patch/inventário, e mova material de classificação incerta para recuperação antes de excluir. `recovery/`, `exports/` e `clients/` são privados/ignorados pelo Git; não inclua-os em artefatos públicos.

Não apague fontes, runs, licenças, backups, exports `*-site` ou evidência final sem autorização explícita. Não envie mensagens nem presuma confirmação de WhatsApp.
