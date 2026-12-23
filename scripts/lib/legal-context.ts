/** Questions for discovery, never an automatic list of services or legal advice. */
export const LEGAL_CONTEXT={
  criminal:{label:'Direito Penal',questions:['Quais situações penais estão confirmadas como parte da atuação?','Quais informações são apropriadas para um contato inicial reservado?'],topics:['contexto penal','primeiro contato e confidencialidade']},
  familia:{label:'Direito de Família',questions:['Quais demandas familiares são atendidas?','Atende pessoas em negociação, processo ou ambos?','Como preserva a privacidade no contato inicial?'],topics:['organização familiar','documentação e atendimento reservado']},
  sucessoes:{label:'Direito das Sucessões',questions:['Realiza inventários ou planejamento sucessório?','Quais modalidades foram confirmadas?'],topics:['patrimônio e sucessão','documentos e participantes']},
  imobiliario:{label:'Direito Imobiliário',questions:['Atende proprietários, compradores, locadores ou empresas?','Quais operações ou conflitos são efetivamente atendidos?'],topics:['imóvel e documentação','etapas da operação']},
  trabalhista:{label:'Direito Trabalhista',questions:['Atende trabalhadores, empregadores ou ambos?','Oferece orientação preventiva, atuação em processos ou ambos?'],topics:['relação de trabalho','cronologia e documentos']},
  previdenciario:{label:'Direito Previdenciário',questions:['Atende RGPS, regime próprio ou ambos?','Quais benefícios e etapas são oferecidos?'],topics:['histórico contributivo','documentos e análise individual']},
  empresarial:{label:'Direito Empresarial',questions:['Qual porte e perfil de empresa é atendido?','Há atuação consultiva, societária ou contenciosa confirmada?'],topics:['rotina da empresa','decisões e responsabilidades']},
  tributario:{label:'Direito Tributário',questions:['Quais contribuintes e esferas tributárias são atendidos?','Quais serviços estão confirmados?'],topics:['obrigações tributárias','documentos e situação fiscal']},
  civil:{label:'Direito Civil',questions:['Quais relações e conflitos civis são atendidos?','Qual público e modalidade de atuação?'],topics:['relações privadas','análise dos fatos e documentos']},
  consumidor:{label:'Direito do Consumidor',questions:['Atende consumidores, fornecedores ou ambos?','Quais demandas foram confirmadas?'],topics:['relação de consumo','registros da contratação']},
  contratual:{label:'Direito Contratual',questions:['Quais tipos de contratos são atendidos?','Elaboração, revisão e negociação foram confirmadas?'],topics:['obrigações e condições','contexto da contratação']}
} as const
export type LegalArea=keyof typeof LEGAL_CONTEXT
