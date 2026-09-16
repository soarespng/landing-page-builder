import {
  JonatasAbout,
  JonatasFinalCta,
  JonatasFooter,
  JonatasHero,
  JonatasLocation,
  JonatasMobileContact,
  JonatasNavigation,
  JonatasProcess,
  JonatasReviewCta,
  JonatasServiceBand,
  JonatasSituationAccordion,
  type JonatasIdentity,
  type JonatasLink,
  type JonatasService,
  type JonatasSituation,
  type JonatasStep,
} from './library/jonatas'

const identity: JonatasIdentity = {
  name: 'Jonatas Andrade', role: 'Advogado', initials: 'JA', city: 'São Paulo · SP',
  whatsappHref: 'https://wa.me/5511947711312?text=Olá%2C%20Dr.%20Jonatas.%20Gostaria%20de%20agendar%20uma%20conversa.',
  mapsHref: 'https://www.google.com/maps/search/?api=1&query=JONATAS%20ANDRADE%20ADVOGADO&query_place_id=ChIJa_OllQH7zpQRBdV8VfuGONw',
  mapEmbed: 'https://www.google.com/maps?q=R.%20Cavalo%20Marinho%2C%201426%2C%20Jardim%20Adelfiore%2C%20S%C3%A3o%20Paulo%20-%20SP&output=embed',
  reviewHref: 'https://search.google.com/local/writereview?placeid=ChIJa_OllQH7zpQRBdV8VfuGONw',
  addressLines: ['R. Cavalo Marinho, 1426', 'Jardim Adelfiore', 'São Paulo — SP, 05223-050'], hours: '09:00 — 17:00',
}
const links: JonatasLink[] = [{href:'#inicio',label:'Início'},{href:'#sobre',label:'Sobre'},{href:'#atuacao',label:'Atuação'},{href:'#primeira-conversa',label:'Como funciona'},{href:'#localizacao',label:'Localização'}]
const services: JonatasService[] = [{title:'Análise inicial',description:'Leitura do contexto e dos documentos disponíveis',icon:'search'},{title:'Orientação preventiva',description:'Riscos e próximos passos antes de decidir',icon:'document'},{title:'Atendimento direto',description:'Conversa pelo WhatsApp com horário marcado',icon:'message'}]
const situations: JonatasSituation[] = [
  {id:'documentos',label:'Documentos e notificações',eyebrow:'Leitura antes da resposta',title:'Recebeu um documento e não sabe o que ele muda?',copy:'Contratos, notificações, cobranças e comunicações formais podem produzir consequências. O atendimento inicial organiza o documento, as datas e o contexto antes de indicar qualquer possibilidade.',items:['Documento recebido recentemente','Prazo mencionado ou possível','Dúvidas sobre obrigações e consequências']},
  {id:'conflitos',label:'Conflitos e impasses',eyebrow:'Contexto antes da reação',title:'Um conflito começou e você precisa entender os caminhos?',copy:'Quando versões, interesses e registros se cruzam, agir sem leitura pode ampliar o problema. A conversa ajuda a separar fatos, provas disponíveis e pontos que exigem análise.',items:['Conversa ou negociação interrompida','Divergência contratual ou patrimonial','Necessidade de organizar provas e registros']},
  {id:'decisoes',label:'Decisões e prevenção',eyebrow:'Critério antes do compromisso',title:'Vai tomar uma decisão com possível impacto jurídico?',copy:'A orientação preventiva pode ajudar a compreender riscos antes de assinar, responder, negociar ou assumir uma obrigação relevante.',items:['Assinatura ou revisão de compromisso','Decisão com impacto financeiro ou familiar','Dúvida sobre como formalizar uma situação']},
]
const steps: JonatasStep[] = [{title:'Envie uma mensagem',description:'Informe seu nome e resuma o assunto sem expor dados confidenciais.'},{title:'Combine um horário',description:'O atendimento funciona de segunda a sexta, das 09h às 17h.'},{title:'Separe o que tiver',description:'Datas, contratos, notificações e conversas podem ajudar a contextualizar.'}]

export function JonatasSite() {
  return <div className="ja-site"><a className="ja-skip" href="#conteudo">Pular para o conteúdo</a><JonatasNavigation identity={identity} links={links}/><main id="conteudo"><JonatasHero identity={identity} image="/images/jonatas-hero-v3.webp"/><JonatasServiceBand services={services}/><JonatasAbout identity={identity} image="/images/jonatas-about-illustrative.webp"/><JonatasSituationAccordion identity={identity} situations={situations}/><JonatasProcess identity={identity} steps={steps}/><JonatasLocation identity={identity}/><JonatasReviewCta identity={identity}/><JonatasFinalCta identity={identity}/></main><JonatasFooter identity={identity} links={links}/><JonatasMobileContact identity={identity}/></div>
}
