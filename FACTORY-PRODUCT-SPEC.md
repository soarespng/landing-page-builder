# Factory V6 — especificação do produto

A Factory cria landing pages comerciais premium, originalmente para advocacia, para apresentar um futuro site personalizado a um potencial comprador. A página apresenta a pessoa ou a marca, a proposta de valor, a atuação e um percurso até o contato. Conteúdo educativo complementa esse percurso.

## Lite com contrato 2

Novas gerações Lite usam Studio por padrão. A direção define a arquitetura com base no conceito individual e nas necessidades do cliente. A implementação recebe a direção validada. Cada chamada exige autorização, com orçamento agregado e sem repetição automática. Runs existentes preservam a estratégia do manifesto.

O scaffold fornece o único aviso geral de demonstração. As propostas podem estar distribuídas entre regiões de atuação. A reconciliação compara o conjunto de ofertas visíveis com o registro editorial e mantém a revisão do plano e das fontes pendente. Uma região de contexto não precisa repetir uma oferta.

Em novas runs Lite, `liteContractVersion: 2` em `factory.json` e no planejamento protegido substitui as regras de composição, canal e quantidade de regiões abaixo. A base factual V6 permanece. Runs sem esse campo preservam o contrato original.

A página apresenta identidade profissional, atuação em contexto e orientação para contato. Navbar com dois ou mais destinos úteis, abertura e footer mantêm a identidade. O QA verifica ao menos três blocos visíveis com título e texto próprio de 48 caracteres ou mais. Um bloco pode cumprir várias funções, inclusive na abertura e no contato. Marque cada bloco com id e `data-product-region` com funções separadas por espaço, incluindo `atuacao` em pelo menos um deles. Não há ordem entre os temas. FAQ, jornada, abordagem e identificação de necessidades são opcionais.

O contato encerra o main com composição livre. Com WhatsApp confirmado, use a ação final e o flutuante discreto. Outras posições são opcionais. Sem confirmação, omita as ações. Preserve endereço, rota e mapa quando aplicáveis. A curadoria automática seleciona até seis candidatas elegíveis. O mínimo padrão de três fotos distintas vale para a página inteira, inclusive fora dos blocos marcados.

As duas referências contextualizadas são estudos privados de composição. O relatório de QA compara até três outros clientes com evidência válida, incluindo runs Lite anteriores sem registro visual. Semelhanças observadas geram alertas privados para revisão humana. A medição técnica não aprova a pertinência comercial, a originalidade ou a veracidade integral da copy.

## Conteúdo e composição V6

O padrão exige navbar, hero, seis regiões substantivas independentes, localização quando aplicável, CTA final próprio e footer. Para advocacia, as seis regiões cobrem atuação ou propostas de serviço, apresentação institucional, abordagem, jornada de atendimento, necessidades do público e FAQ. Cada uma tem conteúdo visível e função distinta. A FAQ oferece pelo menos quatro perguntas com respostas próprias.

O hero apresenta nome, segmento, proposta de valor, necessidade e próximo passo. A navbar tem marca, CTA e quatro destinos úteis na estrutura padrão. O menu móvel tem controles acessíveis. O footer reúne identidade, navegação agrupada, contato, localização aplicável e encerramento. A composição pode variar por cliente em ordem, hero, proporções, grids, tipografia, mídia, ritmo, footer e interações. React/CSS livres, referência visual e comparação estrutural continuam sendo os mecanismos de criação.

Posicionamento, atuação sugerida, abordagem, jornada e FAQs podem ser propostas demonstrativas. Atuação sugerida usa identificação visível e registro editorial privado com aprovação pendente. Credenciais, formação, equipe, experiência, resultados, depoimentos, prêmios, telefones e endereços dependem de evidência. A demonstração tem aviso e noindex. Aprovação de conteúdo, revisão profissional, aprovação visual e autorização de publicação permanecem vinculadas à versão.

## Canal de conversão

Use um único destino WhatsApp em navbar, hero, contexto, CTA final, footer e ação flutuante. O resolvedor registra WhatsApp confirmado, candidato ou indisponível. Telefone válido do scraper pode compor candidato com origem preservada, mas candidato e contato inexistente ficam desabilitados. Somente destino confirmado pode ser link ativo. A mensagem opcional é neutra e definida pelo contrato. Ligação e `tel:` são proibidos. A política de contato versão 2 materializa esses estados no componente protegido, sem impor estilo visual. Execuções anteriores preservam seu contrato até recuperação explícita.

Nas runs Lite com política de contato 4 anteriores ao contrato 2, somente um destino confirmado pelo responsável fica ativo. Hero e contato final são os CTAs principais. Navbar, footer e botão flutuante oferecem acesso utilitário. O CTA contextual é opcional. Destinos divergentes ou pendentes ficam no relatório privado e o WhatsApp fica inativo até confirmação.

Antes da entrega comercial, o responsável registra `confirmedWhatsApp` com a URL exata da versão no processo de aprovação de conteúdo.

## Localização

Na Lite anterior ao contrato 2 com `contactStructure`, a FAQ antecede a seção final de contato e localização. Essa seção reúne título, texto, WhatsApp e, quando houver endereço suficiente, o BusinessMap responsivo com endereço e rota. O footer encerra o fluxo da página e resume a identidade, navegação, contato, endereço e informações legais aplicáveis. O botão flutuante pode ficar fora desse fluxo.

Com endereço suficiente, o componente protegido monta automaticamente o iframe. O embed oficial configurado tem precedência sobre a consulta por endereço normalizado. Endereço e link externo com placeId, quando disponível, complementam o mapa. Falha detectada deixa endereço, link e nova tentativa. Em novas runs Lite, o endereço e o link de rota ficam visíveis mesmo se o embed falhar. A navegação interna usa rolagem suave com redução de movimento respeitada. O QA exige evidência do mapa aberto e pintado para considerar o requisito cumprido. A confirmação profissional da localização continua humana. A publicação autorizada com mapa exige registro da revisão de privacidade do embed.

## Mídia

O padrão usa pelo menos três imagens pertinentes, distintas, carregadas e distribuídas pela página. Logos, ícones, placeholders, duplicatas, imagens invisíveis e screenshots do próprio site ficam fora da contagem. Fotos contextuais têm legenda ilustrativa e origem e licença no manifesto. Curadoria e crítica avaliam função, enquadramento, recorte e pertinência. A preparação bloqueia criação com mídia elegível insuficiente. O proprietário pode registrar exceção explícita vinculada ao cadastro, com responsável, justificativa e mínimo reduzido.

## Aplicação

O contrato tipado em `scripts/lib/factory-product.ts` fornece limites e papéis à preparação e ao plano comercial. O agente cria a página sob essas regras. Build verifica integridade de ativos e localização. QA inspeciona DOM e pintura. A crítica existente avalia valor comercial e acabamento. Refinamentos mantêm os mesmos gates. A exportação exige relatório V6 da versão atual e aprovações existentes.

Novos `factory demo`, `factory prepare`, `factory run` e lotes criados pela CLI usam o produto V6. A opção `--visual-quality` seleciona a geração de direção visual, enquanto os requisitos de produto continuam V6. Use `--visual-assets` para um manifesto local licenciado ou `--media-exception` para uma autorização explícita do proprietário. Execuções históricas mantêm o contrato registrado. Um lote V6 pode adotar uma execução V6 existente pelo par cliente/run e o JSON de entrada correspondente.
