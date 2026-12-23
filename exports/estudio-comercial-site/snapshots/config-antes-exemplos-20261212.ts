// Apenas informações aprovadas devem ser preenchidas. Não inclua dados privados em arquivos publicados.
export const brand={name:'SA Tech',logo:'',whatsapp:'11 990124080',email:'guilherme.soareesc@gmail.com',domain:'',institutional:'',social:[] as {label:string;url:string}[]}
export type Project={id:string;name:string;description:string;category:string;desktop:string;mobile:string;url:string;type:'demonstracao'|'contratado';published:boolean;authorized:boolean}
// Incluir somente projetos com autorização expressa para uso público.
export const projects:Project[]=[]
export type Proposal={id:string;publicAuthorized:boolean;office:string;demoUrl:string;scope:string;benefits:string[];includes:string[];investment:string;payment:string;deadline:string;nextSteps:string}
// Todo conteúdo incluído aqui será público no build, mesmo que o link não seja divulgado.
export const proposals:Proposal[]=[]
