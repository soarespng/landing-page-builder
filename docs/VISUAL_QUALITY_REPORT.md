# Qualidade visual — especialização em advocacia

Rodada local de 03/11/2026. Cinco estudos jurídicos sintéticos e um rascunho adicional de cliente real foram preparados no mesmo caminho de briefing jurídico → direção → React/CSS e JSON → build → QA. As composições foram escritas nesta sessão; não há HTML pronto, template por área ou ramificação por cliente no código de produção. Isso demonstra capacidades e verifica o fluxo local, mas não prova geração autônoma repetível pela CLI.

## Evidência e avaliação

Todos os seis projetos foram renderizados em 1440, 768 e 390, com abertura e página completa. Capturas iniciais foram preservadas. Houve uma rodada de revisão independente por agente, com achados específicos e correção limitada, seguida de recaptura. Não foram fornecidos comp aprovado ou QUALITY BAR externo; a revisão compara o render aos contratos de direção, não certifica padrão externo de agência.

As cinco aberturas têm diferenças de composição: editorial assimétrico rosado com assinatura; campo cobalto corporativo com imagem de transição; contraposição mostarda entre questão trabalhista e pauta; tipografia terracota com índice de operações; abertura central e percurso documental em verde claro. O cliente real adicional apresenta nome, atuação, serviços declarados, endereço/rota e WhatsApp em composição editorial verde. Nada disso cria um modelo obrigatório por especialidade.

Os achados iniciais incluíram sobreposição da ação principal, texto auxiliar menor que 12px, concatenação de palavras no reflow mobile e divergências entre direção e implementação. Foram tratados em lote. No cliente real, corrigiram-se o padding e dimensionamento do endereço, o rótulo explícito do WhatsApp, a mensagem pré-preenchida malformada da fonte e o limite tipográfico contratado. O original da fonte permanece intacto; a transformação do link foi documentada.

## Limites materiais

Fotos são contextuais licenciadas com legenda ilustrativa, não retratos, equipes ou sedes reais. O uso de apenas duas imagens limita a especificidade do conjunto, especialmente a associação da foto de coworking ao contexto imobiliário. Biografias, equipe e retratos reais autorizados continuam necessários quando fizerem parte do projeto contratado. Não foram inventados OAB, anos, credenciais ou resultados. Cinco perfis são fictícios e têm avisos inequívocos; não são clientes comercialmente liberados.

QA técnico não julga sofisticação ou conformidade jurídica. A revisão por agente e seu veredicto de correções têm escopo declarado no pacote privado; não equivalem a aprovação humana/comercial. Os estudos não homologam geração paga, custo de criação, exportação real de versão aprovada, deploy ou conversão.

Pacote privado: clients/_acceptance/legal-specialization-20261103-01/. Ele conserva baseline, jobs, proveniência/licenças, achados/correções, relatórios de render e revisão. Cada execução conserva ART-DIRECTION.json, LEGAL-BRIEF.json, fonte e capturas qa/initial e qa/final. Situação final e bloqueios em [FACTORY_ACCEPTANCE.md](FACTORY_ACCEPTANCE.md).
