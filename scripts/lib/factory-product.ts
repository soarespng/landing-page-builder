export const PRODUCT = {
 version:6,
 roles:['atuacao','institucional','abordagem','jornada','necessidades','faq'],
 bindings:{service:'atuacao',professional:'institucional',attendance:'jornada'},
 whatsapp:['navbar','hero','contextual','final','footer','flutuante'],
 minimum:{images:3,faq:4,navigation:4},
 map:'automatic',
 classification:{
  hard:['WhatsApp e origem','mapa aberto quando aplicável','seis regiões','mídia elegível','FAQ','navbar','footer'],
  creative:['paleta','tipografia','ordem e composição das regiões','tratamento de mídia'],
  human:['qualidade premium','credibilidade profissional','pertinência semântica e visual','confirmação do canal e privacidade'],
 },
} as const

export const productNavigationRequirement=()=>`navbar exige no mínimo ${PRODUCT.minimum.navigation} destinos substantivos distintos, vinculados a substantive. Localização, hero, CTA isolado e footer não contam.`

export type MediaException={businessId:string;role:'factory-owner';approvedBy:string;reason:string;minimumImages:number}
export type ProductRules={version:6;mediaException?:MediaException}
export function productFailure(message:string,width:number,report:string){
 const contact=/whatsapp|tel:|ligaç/i.test(message),map=/mapa|map |iframe|location/i.test(message)
 const region=map?'localização':message.split(':')[0]
 return {viewport:width,region,problem:message,evidence:report,
  action:contact?'Use o destino protegido do contexto e verifique cada ação visível.':map?
    'Renderize o BusinessMap protegido com os dados preparados e verifique a pintura. Se o provedor falhar, revalide antes de alterar a composição.':
    'Corrija a região indicada e reconcilie o plano comercial com o conteúdo renderizado.'}
}
export function minimumImages(rules:ProductRules,businessId:string){
 const exception=rules.mediaException
 if(!exception)return PRODUCT.minimum.images
 if(exception.businessId!==businessId||exception.role!=='factory-owner'||
    !exception.approvedBy?.trim()||!exception.reason?.trim()||
    !Number.isInteger(exception.minimumImages)||exception.minimumImages<0||exception.minimumImages>=PRODUCT.minimum.images)
  throw Error('V6: exceção de mídia exige aprovação explícita do proprietário para este cadastro.')
 return exception.minimumImages
}

export function productDirection(images:number){
 return `CONTRATO DE PRODUTO V6
Crie uma demonstração comercial premium de advocacia. O hero apresenta nome, segmento, valor, necessidade e próximo passo. Conteúdo educativo apoia a decisão de contato.
Planeje seis regiões independentes: ${PRODUCT.roles.join(', ')}. Em COMMERCIAL-PLAN.json, use substantive:{papel:idDaRegiao} para os seis papéis e preserve os vínculos ${Object.entries(PRODUCT.bindings).map(([role,region])=>role+'→'+region).join(', ')}. Marque cada região real com data-product-region igual ao papel. Use títulos e conteúdo próprio. Marque o segmento visível no hero com data-product-segment. Registre atuação proposta como proposed no registro privado, sem rótulos de auditoria na página. FAQ tem pelo menos ${PRODUCT.minimum.faq} perguntas e respostas distintas, usando details/summary.
A ${productNavigationRequirement()} Inclua marca e menu mobile acessível. Footer com identidade, navegação agrupada, contato, localização aplicável e fechamento. CTA final é uma região própria depois do conteúdo, antes do footer.
Use o WhatsApp preparado em ${PRODUCT.whatsapp.join(', ')}. Marque cada ação com data-product-wa igual à posição. Um celular válido pode ser usado como WhatsApp presumido para demonstração, com origem registrada internamente. Sem número válido, omita a ação. Proibidos tel:, ligações e avisos públicos de validação.
Integre BusinessMap com business-location.json. Com endereço válido, exiba diretamente o iframe e o endereço, sem controles técnicos ou link redundante. QA distingue carregamento de pintura comprovada.
Renderize pelo menos ${images} fotos ou ilustrações distintas do manifesto, em momentos distintos, com função narrativa, recorte e licença. Use img/picture com alt, sem legendas repetitivas de auditoria; preserve atribuições exigidas pela licença. Logos, ícones e decoração não contam. Preserve React/CSS livres, varie composição, ritmo e distribuição de mídia. Use o acervo e comparação estrutural existentes.`
}

export const COMMERCIAL_SEMANTIC_PLAN=`Antes de compor, grave semantic-plan.md. Para hero e cada papel substantivo, indique objetivo comercial, pergunta do visitante, informação nova, necessidade concreta, vínculo com o profissional, estado factual (confirmado, indicado/inferido ou proposto com aprovação pendente) e próximo passo esperado. Referencie caminhos ou IDs dos fatos no plano. Trabalhe a partir de CONTENT-PROPOSAL.commercialEditorial e da matriz. Diferencie o trabalho previsto para cada região:
- Hero — identidade, segmento, necessidade e proposta de valor com ação direta.
- Institucional — apresente o profissional pelo nome e explique seu posicionamento com os fatos disponíveis ou uma proposta editorial identificável. Sem biografia fictícia.
- Atuação — descreva campos de atuação e trabalho profissional confirmado ou sugerido com identificação contextual. Exemplos de assuntos e etapas de conversa são insuficientes.
- Abordagem — explique como a proposta de trabalho ajuda o público a entender suas opções, com características sustentadas ou explicitamente propostas.
- Necessidades — apresente situações concretas que levam o público a buscar esse profissional.
- Jornada — explique como iniciar contato e o que pode ser dito nesse primeiro passo, sem atribuir procedimentos futuros.
- FAQ — responda dúvidas distintas ligadas ao segmento e à decisão de contato, sem repetir a jornada.
Compare a contribuição de cada região pelo significado antes de escrever a copy. Se várias regiões só ensinam a reunir documentos ou formular perguntas, limite essa orientação à jornada e dê às demais informação comercial própria. Escolha a ordem e a composição conforme o cliente.`

export const PRODUCT_VISUAL_DIRECTION=`DIREÇÃO VISUAL PERSONALIZADA
Use visualContext.directionContext, plano semântico e ASSET-PLAN para comparar duas direções plausíveis antes do React. Em ART-DIRECTION, justifique a escolha pelo segmento, público, posicionamento, conteúdo, identidade, personalidade e mídia. Use referências recuperadas para extrair princípios de escala, hierarquia, fotografia, ritmo, navegação, superfície, interação e encerramento. Preserve originalidade de marca, textos, código e composição.
Explore repertório editorial, contemporâneo, imersivo, fotográfico, tipográfico, geométrico, assimétrico, modular ou clássico sofisticado. Combine mecanismos conforme sua função. Compare para a abertura enquadramento full-bleed, imagem integrada ou recortada, sobreposição, escala tipográfica, proporções desiguais e composição central ou institucional. Explique quando texto lateral e foto retangular servem melhor ao briefing. WhatsApp fica visível e utilizável.
Distribua mídia, escala e densidade conforme a função das regiões. Considere listas editoriais, grids assimétricos, diagramas ou timelines quando explicarem algo, e superfícies ou blocos tipográficos para marcar transições. Preserve as seis regiões legíveis e independentes. Se usar movimento, respeite prefers-reduced-motion e mantenha o conteúdo visível desde o carregamento.
Coordenar assinatura, tipografia, paleta, ícones, fotografia, navbar e footer. Preserve identidade autorizada. Para identidade demonstrativa, considere assinatura tipográfica ou símbolo abstrato coerente com a tese, evitando monograma automático. A navbar pode ser editorial, sobreposta, sólida, centralizada, assimétrica ou em níveis. O footer fecha a narrativa com assinatura, contraste e informação agrupada. Teste foco, alvos, menu, legibilidade e ordem de leitura em desktop e mobile.
Selecione as imagens por função comercial e composição, considerando contexto, paleta, orientação, crop e licença. Compare recentUses junto com a pertinência. Evite repetir fotografias de checklist, assinatura de documentos ou escritório quando houver alternativas mais específicas, incluindo arquitetura contextual, detalhes e composições editoriais. Fotografia contextual é ilustrativa.
Confronte a direção com o histórico e descreva em GENERATION-TRACE como a escolha muda hero, ordem, geometria, proporções, distribuição da mídia, navbar, footer e ritmo. Troca de paleta e texto são insuficientes. Justifique convergências úteis ao público.`
