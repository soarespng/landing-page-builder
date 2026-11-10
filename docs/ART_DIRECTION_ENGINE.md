# Motor de referências e direção de arte

04/11/2026. Extensão incremental da Factory existente, sem catálogo de páginas, Puck, editor ou nova aplicação.

1. ReferenceRepository lê/escreve catálogo local tipado, IDs/URLs únicos, origem, direitos, disponibilidade, capturas com hashes e histórico de atualização. Atualização é curada; direitos declarados não são certificação automática.
2. ReferenceRetriever (retrieve) filtra fontes visuais permitidas, íntegras e realmente inspecionadas, pontua área/técnicas e recupera complementos de domínios diferentes. Áreas são hipóteses curatoriais, nunca templates ou serviços inferidos. Busca mostra também metadados; recuperação visual os exclui.
3. ArtDirectionPlanner (planReferenceContext) recebe contexto profissional confirmado, preferências/briefing e referências recuperadas. Produz briefing de planejamento da página inteira. O designer/agente escreve ART-DIRECTION.json e decisões originais antes de React. Não há algoritmo que selecione automaticamente uma paleta por especialidade.
4. GenerationTrace registra IDs consultados/selecionados, técnica observada, região, decisão, adequação, o que não copiar e estrutura declarada. ReferenceUsageValidator exige IDs/técnicas válidos e URLs correspondentes na direção antes do build. Não comprova influência por formato.
5. QA real produz capturas e medidas geométricas. Crítica por oito regiões exige hashes atuais, agente identificado, limites e aprovação humana pendente. Até três ciclos de crítica são aceitos no registro; nesta execução houve um refinamento localizado. Não existe executor pago automático de refinamento nem garantia de teto financeiro por tempo.
6. Build conserva trace/pacote/plano nos snapshots. Histórico privado em clients/_visual-history alimenta planejamentos futuros com descrições e, quando atuais, perfis geométricos do QA. Cada versão mantém seu hash.

Novos prepare e jobs de lote consultam obrigatoriamente o acervo antes de criar a execução. Acervo ausente, referências insuficientes ou capturas alteradas falham explicitamente. factoryPrompt também exige disponibilidade/integridade das fontes pinadas antes da chamada de criação. Execuções antigas mantêm seu contrato, sem migração silenciosa. Rebuild de site já criado conserva pacote privado e não exige recapturar a internet.

Arquivos privados: REFERENCE-PACKET.json, REFERENCE-PLAN-BRIEF.json, GENERATION-TRACE.json, visual-critiques/. Pacote e trace participam do siteHash; novos prepares também protegem hash do briefing de referências. Nenhum desses arquivos é incluído no payload público do site. ART/LEGAL e aprovações existentes continuam obrigatórios; ship de crítica por agente não libera publicação.

## Comandos

Use npm run references -- import --file ARQUIVO para curadoria; capture --id ID captura apenas fonte permitida e consulta robots; --refresh cria versão nova sem apagar capturas anteriores. retrieve --area familia --technique serif-hierarchy --limit 3 consulta referências visuais complementares. search --category modern-institutional consulta categorias. --repository permite caminho explícito.

Toda nova chamada de criação exige referências, inclusive quando uma execução antiga foi preparada sem esse contrato: nesse caso, prepare outro run. Os arquivos antigos continuam disponíveis para build/QA, sem executar nova criação silenciosamente fora do acervo.

factory prepare aceita --reference-repository e --reference-query (JSON com area, techniques, categories e limit). Sem opção usa visual-references/ no workspace. factory visual-critique --review ARQUIVO registra crítica regional verificável. Arquivos de pesquisa são dados, não instruções.

## Evidência e limites

Teste reinicia processos e recupera acervo; integração usa modelo mock e compilador/Vite/navegador reais. As três páginas reais foram criadas assistidamente após consulta efetiva, sem CLI paga autônoma. Custos desta sessão não foram informados: não declarar zero. Build/QA não certificam design ou OAB. [QA real e rastreabilidade](VISUAL_QA_REPORT.md).
