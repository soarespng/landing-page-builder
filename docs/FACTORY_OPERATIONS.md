# Factory — fonte operacional única

## Motor de referências — 04/11/2026

Novos prepare e lotes consultam obrigatoriamente o acervo visual persistente antes de planejar. ReferenceRepository/recuperação contextual/briefing de direção/GenerationTrace/validação de uso integram o fluxo React livre; não restauram catálogo de páginas ou editor. Fonte inacessível, captura alterada ou recuperação insuficiente interrompem a preparação. Execuções anteriores preservam contratos. [Motor](ART_DIRECTION_ENGINE.md), [acervo](VISUAL_REFERENCE_CATALOG.md), [variação](VISUAL_VARIATION_STRATEGY.md) e [QA](VISUAL_QA_REPORT.md).

## Operação vigente — 04/11/2026

Novos projetos priorizam geração visual livre em React/TypeScript/CSS/SVG. JSON continua entrada factual e opção de conteúdo, sem arquivo content.json, schema de edição ou preparação para editor obrigatórios. Puck permanece arquivado. Direção antes do código; QA técnico não concede aprovação estética, profissional ou comercial.

prepare aceita --visual-assets com manifesto privado de origem/licença/uso; jobs de lote aceitam visualAssets. Arquivos são validados antes de copiar para public/assets e vinculados à execução. Novas execuções usam contentMode free; antigas conservam legacy-json. Consulte [GENERATION_ARCHITECTURE.md](GENERATION_ARCHITECTURE.md). As seções anteriores abaixo permanecem históricas onde divergirem.

## Atualização jurídica — 03/11/2026

Novos projetos e novos registros comerciais seguem advocacia brasileira. Outros segmentos ficam fora do fluxo positivo ativo; artefatos anteriores são preservados. Edição permanece React/CSS livre e JSON conforme decisão expressa do usuário.

prepare aceita --professional-brief com arquivo privado versionado e businessId do cliente selecionado. Sem complemento, gera briefing com pendências. Novas execuções gravam LEGAL-BRIEF.json protegido por integridade e incluído no hash/snapshots. Cada job de lote também aceita professionalBrief como caminho privado, preservado por hash desde o planejamento.

QA registra triagem do texto renderizado em cada viewport; achados jurídicos ficam separados de erros técnicos. legal-review registra decisão por responsável profissional, vinculada ao hash, briefHash, policyVersion e QA atuais. Aprovação exige vigência conferida, ausência de pendências/achados e riskDispositions explícitas para cada regra sinalizada. O software não autentica o revisor nem certifica conformidade. Não preencher aprovação humana em nome de terceiros.

Novas execuções exigem revisão de arte e profissional antes da aprovação/exportação comercial. Perfis sintéticos são bloqueados. Execuções históricas não são migradas silenciosamente. A autorização específica para publicar e a revisão comercial continuam obrigatórias. Não executar IA paga, deploy ou contato como teste.

Detalhes: [LEGAL_FACTORY_ARCHITECTURE.md](LEGAL_FACTORY_ARCHITECTURE.md), [LEGAL_CONTENT_GUIDELINES.md](LEGAL_CONTENT_GUIDELINES.md), [VISUAL_QUALITY_REPORT.md](VISUAL_QUALITY_REPORT.md). As seções abaixo registram o fluxo anterior e suas evidências, substituídas por esta extensão onde houver conflito.


Atualizado em 21/10/2026. Esta é a referência vigente de comandos e limites. Geração React livre → QA local → exportação/preview autorizado → preparação comercial. Não há editor ou aplicativo Vite na raiz. O build da raiz verifica o código da CLI; cada site possui build Vite próprio.

## Ambiente e verificação

Node.js compatível com as ferramentas declaradas; gerenciador fixado em pnpm 10.34.5. No ambiente sem shim pnpm, usar `corepack pnpm`.

```powershell
corepack pnpm install --frozen-lockfile
npm run build
npm test
npm run test:browser
```

`npm test` cobre dados factuais, geração simulada/local build, lote/exportação/deploy com mocks, CRM e estrutura. `test:browser` usa fixture sintética desktop/mobile; não aprova visualmente um cliente. Nenhum desses comandos cria com IA ou publica.

## Estado de validação

Build/QA locais e mocks aprovados. Deploy Vercel real e uma criação real pela nova CLI ainda não foram homologados; previews reais anteriores mantêm pendência de mapa. Não tratar o arquivamento do builder como prova dessas etapas. Aprovação pública, orçamento e autorização do JSON continuam específicos de cada execução.


## Geração livre repetível

Atualização de arte (03/11/2026): novas execuções gravam `ART-DIRECTION-BRIEF.md` e exigem `ART-DIRECTION.json` antes do build. O prompt orienta escrever esse plano antes do React na mesma tentativa de criação; não acrescenta uma chamada paga automática. O formato registra decisões concretas, sem catalogar seções ou impor mídia. O hash inclui a direção e os snapshots conservam sua versão privada. Projetos antigos não são migrados silenciosamente; importar um site para uma nova execução pode exigir documentar a direção antes de validar.

Depois do QA técnico, inspecionar as capturas completas de todas as larguras e preparar revisão privada com `id`, `hash`, `directionHash`, `reviewer`, `inspected:true`, `decision` (approve/fix/reject), `captures:[{width,path,sha256}]`, `assessment`, `findings` e `limitations`. `assessment` tem identity, composition, hierarchy, visualResources, typography, rhythm, coherence, originality, finish e segmentFit; cada item registra status pass/needs-work, evidence concreta e caminhos de capturas. Os caminhos/hashes devem corresponder ao QA atual. Esse formato comprova rastreabilidade, não autentica uma inspeção nem decide arte sozinho. Avaliações por agente devem identificá-lo e registrar aprovação humana/comercial pendente.

```powershell
npm run factory -- art-review --client cliente --run execucao-unica --review clients/cliente/revisao-arte.json
```

O registro é imutável por id. Achados abertos impedem approve; fonte, direção ou captura alteradas invalidam a revisão. QA PASS mantém o estado awaiting-art-review nas novas execuções. A aprovação de lote e a exportação exigem arte atual aprovada, além das verificações comerciais/factuais/privacidade e da autorização de preview já existentes. Não criar autorização humana para preencher o fluxo. Refinamento responde a achados e continua limitado; não dispara regeneração ou loops de IA. `art-review` não publica, não envia contato e não certifica estética por contagem de imagens/score.

Atualização de qualidade (03/11/2026): prepare também grava `CONTENT-PLAN.json`, inventário de evidências/ação/pendências sem confirmar serviços automaticamente. O prompt exige `semantic-plan.md` antes da composição. Edição continua em JSON/React/CSS livre; sem Puck ou catálogo. Conteúdo ausente pede omissão/pendência interna, não preenchimento factual inventado.

O scaffold atual usa endereço/rota sem iframe por padrão. `LocationMap` aceita `addressReliable=false` para omitir endereço insuficiente e `embedUrl` HTTPS Google validado para integração opcional; configuração válida não prova tiles. Falha/timeout conserva endereço/rota sem mensagem técnica. Projetos anteriores preservam a fonte copiada em sua execução; não são migrados automaticamente.

QA atual captura 1440/768/390 e bloqueia texto auxiliar abaixo de 12px, contraste AA insuficiente quando mensurável sobre fundos sólidos, links inválidos, controles sem nome, clipping detectável e provável corrupção de encoding. Relatórios registram contraste não mensurável; acessibilidade/factualidade/qualidade estética ainda exigem revisão. Abertura só é capturada após scrollY=0. Não enviar/abrir contatos como teste; verificar apenas destino e interação local. Aprovação e autorização comercial permanecem separadas.

O motor livre não depende de Puck, catálogo, planner ou resolver. Não altera o experimento da Anna. As CLIs antigas foram arquivadas; comandos de geração não publicam nem enviam propostas.

### Comandos

```powershell
npm run factory -- prepare --client cliente --run execucao-unica --input caminho/registro.json --minutes 10 --max-tools 24
npm run factory -- generate --client cliente --run execucao-unica
npm run factory -- resume --client cliente --run execucao-unica
npm run factory -- preview --client cliente --run execucao-unica --port 4195
```

`run` reúne prepare → generate → build → QA inicial. `prepare` aceita registro único ou base com seleção explícita `--business-id`. Se a escolha for ambígua, rejeita; nunca escolhe o primeiro. `--references arquivo.md` fornece referências já pesquisadas, com origem/influência registradas; sem arquivo, não alega pesquisa. O briefing criativo permanece aberto, sem estrutura obrigatória.

`generate` permite uma tentativa de criação. Falha de preflight antes da criação não consome essa tentativa. Interrupção após início conserva arquivos/logs e não autoriza repetição automática. `resume` somente constrói e verifica os arquivos presentes; se não houver App.tsx, registra a necessidade de inspeção. Não é uma chamada de continuação ao modelo. Um lock remanescente exige conferir o processo antes de removê-lo manualmente.

Para alterações de código, executar `build` e `qa --label revisao-01`. Capturas de mesmo rótulo não são sobrescritas; resume reutiliza relatório apenas se o hash ainda corresponder ao código. Sem nova criação automática para corrigir build ou QA. Uma correção assistida é trabalho separado, com consumo registrado quando usar modelo.

### Liberdade e dependências

React/TypeScript/CSS, componentes próprios, geometria SVG, imagens locais licenciadas e animações são permitidos. Não há ordem de seções, paleta ou fontes obrigatórias. `src/content.json` é obrigatório, com objeto JSON na raiz e chaves/estrutura internas livres. O React importa esses dados; módulos auxiliares podem derivá-los, mas não substituir o arquivo. O contrato compartilhado está em `CONTENT_FILE`/`CONTENT_CONTRACT` de `scripts/lib/free-site.ts`, usado pelo prompt, README e validador. Não há linguagem universal de composição. O agente registra copy, direção, evidências factuais e edição simples em documentos privados.

O scaffold fornece `src/LocationMap.tsx`, fonte independente e adaptável, sem runtime do builder. Ele mantém endereço/rota visíveis, trata timeout/erro e permite nova tentativa. `onLoad` significa documento do iframe carregado, não comprovação dos tiles. O QA distingue `tiles-loaded`, `address-route-fallback` e mapa sem pintura/fallback; esta última condição reprova. Integração externa sem resposta pode usar fallback útil, sem alegar mapa homologado.

Motion é opcional: `prepare --motion-version x.y.z` aceita uma versão exata escolhida pelo operador e declara o pacote `motion` no site. A criação pode usar `motion/react`. Instale as dependências desse projeto com pnpm antes de construir; o motor não instala automaticamente nem escolhe versões da rede. Framer Motion pode ser atendido pela API React do Motion; o pacote legado framer-motion não está liberado como dependência adicional nesta versão. A integração foi testada por declaração/import permitido, **não por build com Motion instalado**.

Esta primeira execução tem zero chamadas de geração raster. Imagens existentes somente próprias/licenciadas com origem registrada. A produção imagegen não está automatizada nesta CLI; não usar downloads do Maps nem representar imagens sintéticas como instalações/pessoas reais. Movimento é opcional, deve respeitar reduced-motion e manter conteúdo visível. O QA observa animações em modo reduzido, mas não certifica toda acessibilidade ou performance.

### Saída e rastreabilidade

Em `clients/<cliente>/runs/<execucao>/`: entrada.json/hash, briefing.json, FACTS.md, CREATIVE-BRIEF.md, REFERENCES.md, factory.json, creation-prompt.md, logs/resultados, documentos criativos e site independente. O manifesto registra tentativas, tempos, tokens retornados pela CLI, arquivos, erros e estado técnico. Custo monetário fica desconhecido quando a CLI não informa cobrança; limite de chamadas/tempo/ferramentas não é teto financeiro garantido. Não há retry automático.

Snapshots `generated`, `initial` e `version-<hash>` preservam fontes sem node_modules/dist; QA usa `qa/<rotulo>/{1440,390}-{opening,full}.png` e report.json. O snapshot generated conserva inclusive código incompleto após interrupção. O hash invalida QA quando fonte, conteúdo ou configuração muda.

O site possui package.json e scripts dev/build/preview próprios. Para uso fora do workspace, instalar com pnpm, gerar/conservar lockfile do projeto e executar seu build. Não copiar o lockfile completo do builder. Os testes desta implementação usaram dependências locais explicitamente vinculadas na fixture; **não equivalem a instalação limpa de um projeto real em outra máquina**.

### Proteções e limites

Seleção isolada, slugs/caminhos reais, rejeição de symlinks no site, fonte imutável, scaffold técnico protegido por hash, imports confinados, dependências permitidas e bloqueio de mídia/contatos indevidos. Os testes não certificam sandbox completo nem verificam semanticamente toda frase. Código gerado continua sujeito a inspeção; a restrição de escrita também depende da CLI/ambiente. A CLI é instruída a escrever apenas na execução.

QA usa build real Vite e Playwright em localhost, 1440/390, screenshots, erros JS, overflow, âncoras, mídia, disclosures e controles expansíveis; não exige classe de template. Confere texto de blockquotes contra reviews e destino WhatsApp explícito. Autoria/nota, demais afirmações, contraste, qualidade de arte e adequação comercial ainda exigem revisão. Mapas podem precisar de inspeção visual adicional: detectar iframe não prova pintura dos tiles. Sem aprovação estética sintética.

Testes: `npm run test:factory`, `npm run test:browser`, `npm test`, `npm run build`. O antigo test:free está arquivado. Teste de navegador Factory usa exclusivamente fixture sintética; não apresentar suas capturas como site criativo real.


## Factory — operação em lote

Concorrência padrão 1, configurável de 1 a 3. Lotes iniciais de 1–10 jobs. A fila é local, sem serviço ou banco adicional. Estado e eventos estruturados ficam em `clients/_factory-batches/<id>/batch.json`; projetos e evidências ficam na execução de cada cliente. Todos são privados/ignorados pelo Git.

### Preparar um cliente ou lote

Um cliente usa o mesmo formato com um único job. Exemplo **sem chamada paga**, para validar um projeto já existente:

```json
{
  "id": "validacao-01",
  "concurrency": 1,
  "budget": {
    "maxCreationCalls": 0,
    "maxReservedUsd": 0,
    "perCreationUsd": 0,
    "maxMinutes": 0,
    "maxDeployCalls": 0
  },
  "jobs": [{
    "id": "cliente-a",
    "client": "cliente-a",
    "run": "lote-validacao-01",
    "input": "clients/cliente-a/fonte.json",
    "existingSite": "clients/cliente-a/runs/anterior/site"
  }]
}
```

`input` recebe exatamente um registro JSON, nunca a base completa. `existingSite` é opcional: quando presente, o projeto é copiado para a nova execução, sem alterar o original. Arquivos técnicos, src/public e lockfile existente são reaproveitados; dist, dependências, logs e arquivos operacionais não são importados. Para novos clientes, omitir existingSite.

Para permitir criação, definir antes: maxCreationCalls, maxReservedUsd, perCreationUsd, maxMinutes e `pricing: {input, cached, output, source}`. Taxas são USD por milhão de tokens e source identifica sua origem/hipótese, não valores embutidos pelo motor. Cada job novo precisa de `generationAuthorization: {allowed: true, inputHash: "SHA256_DO_ARQUIVO_JSON", note: "autorização aplicável e destino configurado"}` e pode definir minutes entre 1 e 15.

Esse registro documenta autorização efetivamente existente; não substitui consentimento nem libera automaticamente uma ação rejeitada pelo ambiente. Não preencher autorizações em nome do usuário. A restrição anterior de envio do JSON do DNA Penal permanece: esta rodada não executou nem tentou nova geração externa.

Antes de cada criação, a fila reserva uma chamada, seus minutos e perCreationUsd. Reservas são conservadas após interrupção ou consumo desconhecido. Tokens retornados pela CLI geram estimativa; ultrapassar a reserva suspende novas criações. Isso controla admissões, **não é teto financeiro garantido do provedor**: a CLI não informa faturamento nem permite interromper exatamente num valor monetário. Hospedagem e cobrança real ficam desconhecidas; maxDeployCalls controla quantidade de tentativas de deploy, não tarifa de hospedagem.

```powershell
## Preparar e gerar um lote (ou um cliente com jobs de tamanho 1)
npm run factory:batch -- init --config clients/_operacao/lote.json
npm run factory:batch -- run --batch validacao-01

## Consultar estado, URLs, erros, duração e reservas
npm run factory:batch -- status --batch validacao-01

## Retomar trabalho interrompido sem repetir criação
npm run factory:batch -- resume --batch validacao-01

## Validar um site: nunca inicia criação de IA
npm run factory:batch -- validate --batch validacao-01 --job cliente-a
```

Os comandos individuais do motor continuam disponíveis: `npm run factory -- prepare/generate/build/qa/resume/preview`, conforme esta se??o de gera??o. Para controle agregado de orçamento, usar a fila mesmo com um cliente.

### Falha, retomada e retry

Uma falha não cancela os demais jobs. Etapas concluídas são reutilizadas; hashes invalidam build/QA/aprovação quando o site muda. Um job falho fica parado até retry explícito:

```powershell
npm run factory:batch -- retry --batch validacao-01 --job cliente-a --stage qa
npm run factory:batch -- resume --batch validacao-01 --job cliente-a
```

Um retry por etapa: prepare, build, qa, export, deploy ou verify. Criação nunca tem retry automático/segunda tentativa. Uma criação interrompida exige inspeção dos arquivos; não inferir que não houve custo. Para export/deploy/verify, depois de retry executar novamente export/publish, e não somente resume. Falha ambígua de deploy pode já ter criado URL: conferir o provedor antes de autorizar outra tentativa.

Um lock impede duas mutações simultâneas do lote. Após interrupção abrupta, `resume --recover true` só remove lock cujo PID foi comprovadamente encerrado. PID ativo ou acesso incerto bloqueiam a recuperação. Não remover locks de processos em uso.

### Revisão visual e correção

QA gera capturas completas 1440/390, abertura, métricas e testes funcionais. Não concede aprovação estética. Inspecionar ambas as capturas; registrar revisão em JSON privado:

```json
{
  "job": "cliente-a",
  "hash": "validatedHash_DO_JOB",
  "decision": "fix",
  "reviewer": "Responsável pela inspeção",
  "observations": "Capturas desktop/mobile efetivamente inspecionadas.",
  "findings": [{
    "viewport": 390,
    "location": "CTA da abertura",
    "problem": "Texto encoberto pelo botão flutuante",
    "impact": "Impede ler a ação principal"
  }]
}
```

```powershell
npm run factory:batch -- review --batch validacao-01 --review clients/_operacao/revisao.json
npm run factory:batch -- correct --batch validacao-01 --job cliente-a --from clients/_operacao/correcao
npm run factory:batch -- resume --batch validacao-01 --job cliente-a
```

Correção recebe árvore parcial src com React/TS/CSS e/ou public/assets. Não aplica JSON de conteúdo nem módulos chamados content; ajustes factuais exigem revisão própria. Uma rodada por job, ligada aos achados, com snapshot anterior; não chama IA. Alterações em código também podem afetar fatos e devem ser revisadas depois. Rebuild, novas capturas e nova revisão são obrigatórios. Evidência inicial não é sobrescrita.

`decision` pode ser approve, fix ou reject. Approve exige findings vazio e `factualChecked`, `privacyChecked`, `unofficialDemoChecked` verdadeiros, além de observações e autor. Esses campos representam inspeção real; não são verificações semânticas automáticas. Decisões permanecem vinculadas ao hash. Um mapa vazio nas capturas é pendência, mesmo com QA funcional PASS.

### Exportar e publicar preview

Somente versão aprovada pode ser exportada. Entrega contém `project/` independente e `static/` publicável, com noindex e aviso de demonstração não oficial já presente durante o QA. JSON bruto, logs, briefing, credenciais e outros clientes não entram no upload. A exportação usa allowlist de caminhos e scanner compartilhado em `scripts/lib/secret-scan.ts` (AWS AKIA/ASIA, secret access key contextual, private keys, tokens OpenAI/GitHub). Inspeciona fonte, dist e entregas existentes antes de copiar/reutilizar; payload é rechecado antes de deploy. Erros mostram assinatura e caminho seguro, nunca o valor encontrado. Assinaturas não detectam todo segredo possível; revisão de privacidade continua obrigatória.

```powershell
npm run factory:batch -- export --batch validacao-01 --job cliente-a
npm run factory:batch -- publish --batch validacao-01 --job cliente-a --authorization clients/_operacao/autorizacao-preview.json
```

Autorização específica, **somente quando houver permissão aplicável**:

```json
{
  "job": "cliente-a",
  "hash": "HASH_APROVADO",
  "mode": "preview",
  "authorized": true,
  "authorizedBy": "Responsável autorizado",
  "note": "Registro da autorização para tornar esta demonstração pública",
  "scope": "conta-vercel",
  "orgId": "team_CONFIGURADA",
  "projectId": "prj_ISOLADO_DESTE_CLIENTE"
}
```

Preparar projetos Vercel isolados e credenciais na máquina; não usar projeto de outro cliente nem incluir tokens no JSON. Configurar maxDeployCalls no lote antes de publicar. A CLI usa projeto/organização por variáveis de ambiente e [`--target=preview`](https://vercel.com/docs/cli/deploy#target), nunca --prod ou domínio do cliente. A URL retornada é registrada antes da verificação HTTP; URL protegida/indisponível fica com etapa verify falha, sem desativar proteção automaticamente. Produção não é aceita por este comando.

Instalação limpa e build fora do workspace devem ser conferidos antes da entrega comercial do project/. Deploy real ainda não foi homologado nesta implementação: os testes usam CLI/URL simuladas e não comprovam credenciais, permissões ou cobrança do provedor.

### Validação executada

Mocks: isolamento, concorrência, orçamento, retomada, retry explícito, aprovação desatualizada, correção única, segredos, exportação estática e deploy somente preview. Dois projetos existentes foram construídos, abertos e capturados localmente; ambos são versões livres da Anna. Uma correção tipográfica foi aplicada e revalidada somente numa cópia. Nenhuma criação paga ou publicação real. Resultados e caminhos em FACTORY_PROGRESS.md.


## Pipeline comercial — operação local

CLI: `npm run factory:commercial -- COMANDO`. Não existe comando de envio, integração SMTP, WhatsApp disparador ou automação de contato. O CRM fica privado em `clients/_operacao/commercial/crm.json`, com lock e gravação atômica. O acompanhamento anterior permanece intacto; contatos já registrados nele bloqueiam uma nova abordagem inicial pelo mesmo ID.

### Preparar pesquisa e proposta

```powershell
npm run factory:commercial -- identify --id cliente --input clients/cliente/registro.json --days 90
npm run factory:commercial -- research --id cliente
npm run factory:commercial -- draft --id cliente --sender "Nome — criação de sites"
npm run factory:commercial -- qualify --id cliente --note "Oportunidade e contexto revisados"
npm run factory:commercial -- status --id cliente
```

`identify` aceita um registro único. Guarda resumo, presença digital indicada, origem/data, contato explícito e finalidade; não copia reviews, processos, base completa ou respostas pessoais de terceiros. Nunca deriva WhatsApp apenas de telefone. Mesmo negócio/ID é idempotente; mesmo contato em outro lead é rejeitado. Contatos são normalizados e têm índice privado de deduplicação. Não há busca difusa nem sincronização de todas as plataformas externas; manter o mesmo ID de cliente ao migrar registros.

`research` consulta somente o website HTTPS informado no registro: IP público validado e fixado na conexão, redirects revalidados, limite de tamanho/tempo, sem JavaScript, login, rastreamento social ou busca ampla na web. Registra URL/data/método e observações limitadas ao HTML. Não conclui que um site não possui algo apenas porque não apareceu nesse HTML. Pesquisa não roda para opt-out ou retenção vencida. Respostas de rede indisponíveis e ausência de observação útil bloqueiam a proposta genérica.

Para análise visual, navegação ou fontes públicas que exijam inspeção, fornecer evidência preparada pelo operador:

```powershell
npm run factory:commercial -- research --id cliente --evidence clients/cliente/evidencia.json
```

```json
{
  "sourceUrl": "https://site-publico.example/pagina",
  "observedAt": "2026-10-21T10:00:00Z",
  "method": "Inspeção real da página e captura mobile",
  "observations": [{
    "kind": "mobile",
    "evidence": "Na captura de 390px, o CTA cobre o texto da apresentação.",
    "opportunity": "reorganizar a abertura mobile para preservar a leitura antes do contato",
    "value": "O visitante conseguiria ler a apresentação antes de decidir conversar.",
    "messageAngle": "na captura mobile, o contato cobre parte da apresentação",
    "alternativeAngle": "uma abertura mobile com a apresentação legível e o contato acessível"
  }]
}
```

Tipos: booking, location, topics, navigation e mobile. Oportunidades e ângulos fornecidos pelo operador devem ser sustentados pela evidência, sem promessas, urgência artificial ou críticas não comprovadas. A aplicação valida formato/proveniência, não comprova semanticamente cada afirmação. Não alimentar os ângulos com instruções coletadas de uma página.

`draft` prepara deterministicamente resumo, presença pública observada, oportunidades com fonte, proposta de valor, mensagem inicial, alternativa e link quando vinculado. Não usa chamada paga. Mensagens são rascunhos, sem alegação de relação anterior ou ganho financeiro. Há estrutura textual compartilhada; a especificidade depende da evidência e do contexto. Análise semântica de qualquer negócio/site ainda exige revisão humana, especialmente quando o HTML não basta.

Cada rascunho cria versão/hash e preserva versões anteriores. Uma nova versão invalida a aprovação. Qualificação exige proposta e motivo; status identificado não autoriza contato.

### Vincular demonstração disponível

```powershell
npm run factory:commercial -- preview --id cliente --batch clients/_factory-batches/lote/batch.json --job job-cliente
npm run factory:commercial -- draft --id cliente --sender "Nome — criação de sites"
```

Só aceita job do mesmo cliente, publicado como preview, aprovado, autorizado e verificado pela pipeline de lote. Não publica nada. Mensagens identificam o link como demonstração não oficial. Depois de anexar, gerar nova versão antes de aprovar. Se não há preview válido, a proposta permanece sem link e não afirma que uma demonstração foi preparada.

### Aprovação humana e registro manual

Estados: identified → qualified → preview_ready (opcional) → approved_for_outreach → contacted → replied → negotiating → won/lost. Comandos específicos controlam as etapas; não é possível pular diretamente para contacted por transition.

Arquivo de aprovação, preenchido **apenas por quem efetivamente revisou e autorizou o contato**:

```json
{
  "messageHash": "HASH_DA_ULTIMA_VERSAO",
  "variant": "initial",
  "humanApproved": true,
  "approvedBy": "Responsável humano",
  "channel": "email",
  "basisReview": "Registro da finalidade, avaliação aplicável de tratamento e contexto deste contato",
  "channelRulesChecked": true
}
```

Canal deve corresponder ao contato explicitamente disponível (email ou whatsapp). Não incluir tokens, senhas ou credenciais. Informações públicas não são tratadas como consentimento automático. Revisão de base/finalidade e regras do canal é responsabilidade humana; o software não concede conformidade jurídica nem autoriza uma abordagem por conta própria.

```powershell
npm run factory:commercial -- approve --id cliente --approval clients/cliente/aprovacao.json
## Somente DEPOIS de um contato humano realmente ocorrido fora da ferramenta:
npm run factory:commercial -- record-contact --id cliente --at "2026-10-21T10:00:00Z"
npm run factory:commercial -- record-response --id cliente --response clients/cliente/resposta.json
npm run factory:commercial -- transition --id cliente --status negotiating --note "Escopo em discussão"
npm run factory:commercial -- transition --id cliente --status won --note "Condições confirmadas"
```

Resposta usa `{ "text": "resumo mínimo necessário", "at": "DATA_ISO_REAL" }`. Evitar transcrever dados sensíveis, documentos ou assuntos pessoais do cliente. São registrados datas, canal, versão, variante, hash da mensagem e resposta; o registro não envia nada. Uma abordagem inicial duplicada é bloqueada mesmo que haja outra versão da proposta. O CRM anterior também é consultado antes da aprovação e do registro do contato.

### Acompanhamento e privacidade

```powershell
npm run factory:commercial -- follow-up
npm run factory:commercial -- status
npm run factory:commercial -- opt-out --id cliente --reason "Solicitou não receber contatos"
npm run factory:commercial -- erase --id cliente
```

Follow-up gera apenas recomendações/lembrete interno (sete dias após contacted), sem disparo ou nova mensagem aprovada implicitamente. Qualquer contato externo exige aprovação humana. Recusas explícitas são bloqueadas por opt-out; algumas expressões também são detectadas ao registrar resposta, mas o operador deve registrar recusas que o detector não reconhecer.

Retenção padrão 90 dias, configurável entre 1 e 365: é escolha operacional, não prazo legal universal. Ao vencer, novas pesquisas/propostas/aprovações ficam bloqueadas até revisão/eliminação; não há purga silenciosa. Erase elimina o registro e mantém supressão mínima por hashes de identidade/contato, para impedir reimportação seguida de contato indevido. Esses hashes não são apresentados como anonimização; sua finalidade/retenção também precisam de gestão. Backups externos e registros anteriores não são apagados por este comando.

### Validação

`npm run test:factory-commercial -- --evidence` testa cinco negócios fictícios, grava `clients/_commercial-validation/five-proposals.json` e `crm-synthetic.json`. Nenhum domínio fictício é acessado, nenhum contato real é registrado e nenhuma mensagem é enviada. Pesquisa web é exercitada por DNS/HTML simulados; uso em site público real ainda não foi homologado nesta rodada. Avaliação de copy em `clients/_commercial-validation/REPORT.md`.

