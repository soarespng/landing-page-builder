# Factory V6 — especificação do produto

A Factory cria landing pages comerciais premium, originalmente para advocacia, para apresentar um futuro site personalizado a um potencial comprador. A página apresenta a pessoa ou a marca, a proposta de valor, a atuação e um percurso até o contato. Conteúdo educativo complementa esse percurso.

## Conteúdo e composição

O padrão exige navbar, hero, seis regiões substantivas independentes, localização quando aplicável, CTA final próprio e footer. Para advocacia, as seis regiões cobrem atuação ou propostas de serviço, apresentação institucional, abordagem, jornada de atendimento, necessidades do público e FAQ. Cada uma tem conteúdo visível e função distinta. A FAQ oferece pelo menos quatro perguntas com respostas próprias.

O hero apresenta nome, segmento, proposta de valor, necessidade e próximo passo. A navbar tem marca, CTA e quatro destinos úteis na estrutura padrão. O menu móvel tem controles acessíveis. O footer reúne identidade, navegação agrupada, contato, localização aplicável e encerramento. A composição pode variar por cliente em ordem, hero, proporções, grids, tipografia, mídia, ritmo, footer e interações. React/CSS livres, referência visual e comparação estrutural continuam sendo os mecanismos de criação.

Posicionamento, atuação sugerida, abordagem, jornada e FAQs podem ser propostas demonstrativas. Atuação sugerida usa identificação visível e registro editorial privado com aprovação pendente. Credenciais, formação, equipe, experiência, resultados, depoimentos, prêmios, telefones e endereços dependem de evidência. A demonstração tem aviso e noindex. Aprovação de conteúdo, revisão profissional, aprovação visual e autorização de publicação permanecem vinculadas à versão.

## Canal de conversão

Use um único destino WhatsApp em navbar, hero, contexto, CTA final, footer e ação flutuante. O resolvedor registra WhatsApp confirmado, candidato ou indisponível. Telefone válido do scraper pode compor candidato com origem preservada, mas candidato e contato inexistente ficam desabilitados. Somente destino confirmado pode ser link ativo. A mensagem opcional é neutra e definida pelo contrato. Ligação e `tel:` são proibidos. A política de contato versão 2 materializa esses estados no componente protegido, sem impor estilo visual. Execuções anteriores preservam seu contrato até recuperação explícita.

Antes da entrega comercial, o responsável registra `confirmedWhatsApp` com a URL exata da versão no processo de aprovação de conteúdo.

## Localização

Na Factory Lite, a FAQ antecede a seção final de contato e localização. Essa seção reúne título, texto, WhatsApp e, quando houver endereço suficiente, o BusinessMap responsivo com endereço e rota. O footer encerra o fluxo da página e resume a identidade, navegação, contato, endereço e informações legais aplicáveis. O botão flutuante pode ficar fora desse fluxo.

Com endereço suficiente, o componente protegido monta automaticamente o iframe. O embed oficial configurado tem precedência sobre a consulta por endereço normalizado. Endereço e link externo com placeId, quando disponível, complementam o mapa. Falha detectada deixa endereço, link e nova tentativa. O QA exige evidência do mapa aberto e pintado para considerar o requisito cumprido. A confirmação profissional da localização continua humana. A publicação autorizada com mapa exige registro da revisão de privacidade do embed.

## Mídia

O padrão usa pelo menos três imagens pertinentes, distintas, carregadas e distribuídas pela página. Logos, ícones, placeholders, duplicatas, imagens invisíveis e screenshots do próprio site ficam fora da contagem. Fotos contextuais têm legenda ilustrativa e origem e licença no manifesto. Curadoria e crítica avaliam função, enquadramento, recorte e pertinência. A preparação bloqueia criação com mídia elegível insuficiente. O proprietário pode registrar exceção explícita vinculada ao cadastro, com responsável, justificativa e mínimo reduzido.

## Aplicação

O contrato tipado em `scripts/lib/factory-product.ts` fornece limites e papéis à preparação e ao plano comercial. O agente cria a página sob essas regras. Build verifica integridade de ativos e localização. QA inspeciona DOM e pintura. A crítica existente avalia valor comercial e acabamento. Refinamentos mantêm os mesmos gates. A exportação exige relatório V6 da versão atual e aprovações existentes.

Novos `factory demo`, `factory prepare`, `factory run` e lotes criados pela CLI usam o produto V6. A opção `--visual-quality` seleciona a geração de direção visual, enquanto os requisitos de produto continuam V6. Use `--visual-assets` para um manifesto local licenciado ou `--media-exception` para uma autorização explícita do proprietário. Execuções históricas mantêm o contrato registrado. Um lote V6 pode adotar uma execução V6 existente pelo par cliente/run e o JSON de entrada correspondente.
