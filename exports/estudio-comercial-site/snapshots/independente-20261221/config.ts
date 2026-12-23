// Apenas informações aprovadas devem ser preenchidas. Não inclua dados privados em arquivos publicados.
export const brand={name:'JurisAtto',logo:'',whatsapp:'5511990124080',email:'guilherme.soareesc@gmail.com',domain:'jurisatto.com.br',institutional:'Agência JurisAtto · Design e tecnologia para advocacia.',social:[] as {label:string;url:string}[]}
export type Project={id:string;name:string;description:string;category:string;desktop:string;mobile:string;url:string;type:'demonstracao'|'contratado';published:boolean;authorized:boolean}
// Demonstrações com autorização expressa para divulgação comercial, registrada em 16/12/2026.
export const projects:Project[]=[
 {id:'margarete-advocacia',name:'Margarete Advocacia',description:'Demonstração de advocacia trabalhista com presença acolhedora e comunicação clara.',category:'Advocacia trabalhista',desktop:'/projetos/margarete-advocacia-desktop.webp',mobile:'/projetos/margarete-advocacia-mobile.webp',url:'/margarete-advocacia',type:'demonstracao',published:true,authorized:true},
 {id:'marleide-advocacia',name:'Marleide Advocacia',description:'Demonstração de advocacia trabalhista e criminal com composição visual marcante.',category:'Advocacia trabalhista e criminal',desktop:'/projetos/marleide-advocacia-desktop.webp',mobile:'/projetos/marleide-advocacia-mobile.webp',url:'/marleide-advocacia',type:'demonstracao',published:true,authorized:true}
]
export type Proposal={id:string;publicAuthorized:boolean;office:string;demoUrl:string;scope:string;benefits:string[];includes:string[];investment:string;payment:string;deadline:string;nextSteps:string}
// Todo conteúdo incluído aqui será público no build, mesmo que o link não seja divulgado.
export const proposals:Proposal[]=[]
