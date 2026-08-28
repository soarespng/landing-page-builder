# Sistema de Sites para Advocacia

> A decomposição das 26 referências visuais e o catálogo derivado estão em `REFERENCIAS_VISUAIS_ADVOCACIA.md`.

## Objetivo

- Criar sites personalizados exclusivamente para advocacia.
- Entregar qualidade visual autoral sem aparência de template ou site gerado por IA.
- Permitir alterações futuras sem comprometer a coerência do projeto.

## Estratégia inicial

- Começar com um site completo de alta qualidade.
- Validar três sites visualmente distintos antes de criar automações.
- Transformar padrões aprovados em componentes reutilizáveis.
- Implementar editor e geração automática somente após validar o sistema manualmente.

## Importação de dados do cliente

- Aceitar arquivos JSON exportados de crawlers do Google Places.
- Permitir arquivos com um lead ou listas contendo diferentes nichos.
- Identificar e listar somente registros relacionados à advocacia.
- Normalizar nome, categoria, áreas aparentes, telefone, endereço, cidade, localização, horários, site, URL do Google, imagens e reputação.
- Preservar o dado bruto e registrar a origem de cada campo normalizado.
- Diferenciar dados confirmados, importados, inferidos e pendentes.
- Exigir seleção e revisão do lead antes de criar o site.
- Não publicar nota, quantidade de avaliações, fotos ou categorias inferidas sem confirmação explícita.
- Não tratar categorias do Google como comprovação de especialidade profissional.
- Informar campos ausentes, inconsistentes e registros fechados temporária ou permanentemente.

## Direção artística

- Define personalidade, tipografia, cores, espaçamento, imagens, formas, movimento e tom da copy.
- Também recomenda composição, componentes e variações adequadas.
- Não deve funcionar como tema ou troca superficial de aparência.
- Deve orientar as escolhas sem bloquear personalizações individuais.

### Direções iniciais sugeridas

- Editorial: autoridade, tipografia expressiva e composição assimétrica.
- Precisão: estrutura modular, clareza, método e aparência técnica.
- Humana: proximidade, retratos, formas suaves e linguagem acolhedora.

## Camadas de personalização

1. Direção artística: regras globais de identidade.
2. Composição: seções utilizadas e sua ordem.
3. Variante: estrutura visual escolhida para cada seção.
4. Configurações: ajustes específicos de conteúdo, mídia e apresentação.

## Liberdade dos componentes

- Cada seção pode usar uma variante diferente da recomendada pela direção artística.
- A variante escolhida deve herdar tokens e identidade do site.
- Combinações devem ser classificadas como recomendadas, compatíveis ou livres.
- Combinações livres devem gerar aviso para revisão, não bloqueio.

## Biblioteca de componentes

- Usar componentes headless acessíveis para comportamentos básicos, como accordion, tabs, dialog e dropdown.
- Criar componentes visuais próprios para navbar, hero, serviços, áreas de atuação, provas, equipe, CTA, contato e footer.
- Evitar bibliotecas visuais com identidade reconhecível, como base principal do produto.
- Manter design system próprio com tokens de cor, tipografia, espaçamento, bordas e movimento.

## Referências visuais

- Usar Figma e referências externas para pesquisa e validação visual.
- Não copiar referências literalmente.
- Agrupar referências por estrutura, não apenas por aparência.
- Treze referências de hero devem resultar em aproximadamente quatro a seis estruturas fundamentais.
- Criar uma nova variante somente quando estrutura ou comportamento forem realmente diferentes.

## Personalização por seção

- Conteúdo: título, subtítulo, textos, CTAs, listas e provas.
- Mídia: imagem, vídeo, enquadramento, posição e texto alternativo.
- Estrutura: variante, alinhamento, proporção, altura e ordem dos elementos.
- Visibilidade: exibir ou ocultar elementos e seções.
- Aparência: superfície, contraste, densidade e intensidade visual dentro dos limites do sistema.

## Conteúdo e copy

- Basear a copy em área jurídica, público, problema, oferta, objeções, provas e próximo passo.
- Não inventar resultados, especializações, credenciais ou promessas.
- Produzir conteúdo suficiente para que o site tenha profundidade e não pareça vazio.
- Priorizar conteúdo educativo sobre cada tema jurídico, funcionamento do atendimento, etapas, documentos, cuidados e dúvidas frequentes.
- Não depender da história pessoal do advogado para preencher a página.
- Separar claramente informação jurídica geral de informações confirmadas sobre o profissional ou escritório.
- Evitar aconselhamento específico, garantia de resultado ou afirmações absolutas.
- Evitar textos genéricos, repetitivos e placeholders no site final.
- Adaptar tom e ritmo da copy à direção artística.
- Manter conteúdo editável independentemente do layout.

### Estrutura recomendada da copy

- Abertura: área atendida, contexto do visitante e próximo passo.
- Visão geral: explicação simples do tema jurídico.
- Situações atendidas: cenários em que a orientação pode ser necessária.
- Como funciona: etapas do atendimento e possíveis encaminhamentos.
- Direitos e cuidados: informações relevantes sem prometer conclusão jurídica.
- Documentos: materiais normalmente úteis para a análise inicial.
- Prazos e urgência: alerta educativo para não adiar orientação quando houver prazo possível.
- Perguntas frequentes: dúvidas práticas e objeções antes do contato.
- Conteúdos relacionados: aprofundamentos sobre assuntos da mesma área.
- Contato: orientação clara sobre como iniciar o atendimento.

### Regras editoriais

- Usar títulos específicos em vez de chamadas vagas.
- Explicar termos técnicos em linguagem simples.
- Criar parágrafos curtos, listas e destaques para facilitar leitura.
- Não repetir a mesma explicação em várias seções.
- Cada seção deve responder a uma dúvida real do visitante.
- Incluir aviso de que o conteúdo é informativo e não substitui análise individual.

## Componentes sugeridos

### Estrutura principal

- Navbar: marca, navegação, área de atendimento e CTA.
- Hero: contexto jurídico, proposta principal, CTA e apoio visual.
- Introdução ao tema: resumo educativo da área ou problema.
- Situações atendidas: cards ou lista de cenários comuns.
- Áreas de atuação: navegação por serviços e temas jurídicos.
- Explicação detalhada: blocos de conteúdo para aprofundar assuntos importantes.
- Como funciona: etapas do primeiro contato ao acompanhamento.
- Documentos necessários: checklist para preparação inicial.
- Direitos e cuidados: alertas e informações relevantes.
- FAQ: dúvidas frequentes organizadas por assunto.
- Conteúdos relacionados: artigos ou guias complementares.
- Perfil profissional: somente com dados confirmados.
- Credenciais e provas: registros, formação, publicações e avaliações autorizadas.
- Contato: WhatsApp, telefone, formulário, horários e localização.
- CTA final: resumo do próximo passo.
- Footer: dados institucionais, navegação, políticas e aviso informativo.

### Componentes opcionais

- Índice lateral para páginas jurídicas extensas.
- Glossário de termos jurídicos.
- Linha do tempo de procedimento ou processo.
- Comparação entre situações ou caminhos possíveis.
- Download de checklist ou guia.
- Bloco de prazo ou urgência, sem contagem enganosa.
- Depoimentos, somente quando permitidos e autorizados.
- Mapa e áreas geográficas de atendimento.
- Barra fixa de contato no mobile.

### Variações prioritárias

- Hero: editorial assimétrico, dividido com imagem, centralizado, retrato e modular informativo.
- Áreas de atuação: cards, lista editorial e índice categorizado.
- Conteúdo detalhado: texto com mídia, índice lateral e capítulos alternados.
- Processo: etapas verticais, linha do tempo e fluxo modular.
- FAQ: accordion, lista aberta e navegação por categorias.
- Contato: WhatsApp direto, formulário dividido e painel com localização.
- Footer: institucional em colunas, editorial e minimalista.

## Imagens

- Definir acervos padrão coerentes com cada direção artística.
- Permitir substituição individual por projeto e por seção.
- Registrar contexto, proporção, enquadramento e texto alternativo.
- Evitar imagens genéricas de banco associadas a martelo, balança ou aperto de mãos.

## Responsividade

- Projetar cada variante para mobile, tablet e desktop desde o início.
- Não tratar mobile apenas como versão empilhada do desktop.
- Testar conteúdo curto, longo, com imagem e sem imagem.
- Definir comportamento responsivo como parte da especificação do componente.

## Qualidade mínima

- Acessibilidade de teclado, foco, contraste e semântica.
- SEO básico e metadados editáveis.
- Performance adequada e imagens otimizadas.
- CTAs e formulários funcionais antes da publicação.
- Export independente do editor e pronto para hospedagem.
- Revisão visual obrigatória nos três viewports.
- Validação de schema e relatório campo a campo para toda importação JSON.

## Ordem de desenvolvimento

1. Definir estratégia e requisitos do nicho jurídico.
2. Criar um site completo e aprová-lo visualmente.
3. Criar mais dois sites estruturalmente distintos.
4. Extrair tokens, componentes e regras compartilhadas.
5. Implementar variações e compatibilidades.
6. Criar schema de conteúdo e composição.
7. Implementar editor visual.
8. Implementar geração assistida e automações.
9. Implementar export e validação final.

## Princípios de decisão

- Qualidade antes de quantidade.
- Especialização antes de expansão de nichos.
- Composição antes de automação.
- Reutilização sem uniformização.
- Personalização com limites coerentes.
- Nenhuma opção deve existir sem uso real e validação responsiva.

## Regra anti-generalismo

- O editor nunca deve criar uma variante apenas alterando cores, bordas ou alinhamento do mesmo markup.
- Toda opção exibida deve corresponder a um componente React estruturalmente próprio e proveniente de um site aprovado.
- Componentes genéricos não podem substituir silenciosamente componentes ausentes de uma família.
- Quando uma família não possuir uma implementação aprovada para determinada função, essa opção não será exibida.
- Navegação, hero, contato e rodapé formam a moldura protegida da identidade; não podem ser removidos nem reordenados livremente.
- Seções editoriais podem ser reordenadas, ocultadas e removidas somente dentro da moldura protegida.
- Trocar a família visual deve trocar markup, geometria, tipografia, comportamento e tokens em conjunto.
- Novos componentes entram no editor somente após validação visual em desktop, tablet e mobile.
