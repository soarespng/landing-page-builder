# Plano de produto — sites para advocacia

Data: 16/09/2026. Status: proposta para discussão e implementação incremental.

A sequência operacional atual, com correções P0 e critérios de aceite por entrega, está em [PLANO_EXECUCAO.md](PLANO_EXECUCAO.md). Use-a para ordenar o trabalho; este documento mantém a visão do produto e o diagnóstico.

Objetivo: transformar dados de prospecção em pilotos convincentes, rápidos de revisar e diferentes entre si, com entrega comercial compatível com R$ 1.000 por site.

Decisão atualizada do usuário: aproveitar da base ramo, informações de serviços, contatos, localização, reviews e outros fatos relevantes. Produzir internamente imagens, copy, layout e identidade. Não usar fotos do Google Maps nos pilotos nem condicionar seleção à disponibilidade delas.

Este plano resulta de leitura do código e da documentação. Os problemas abaixo identificam caminhos concretos no código; não substituem reprodução no navegador. Os relatórios antigos de QA não certificam a experiência atual. Nenhuma mudança de aplicação foi feita nesta etapa.

## 1. Modelo comercial e hipóteses iniciais

- Público definido pelo usuário: qualquer perfil com oportunidade na base. Usar grupos de validação distintos (autônomo, pequeno escritório, atuação específica, generalista), sem restringir comercialmente a uma área.
- Modelo definido pelo usuário: R$ 1.000 pela criação; deploy na conta do cliente, domínio e entrega do código como produto. Sem serviço de manutenção; evoluções futuras cobradas separadamente.
- Oferta inicial sugerida: página institucional responsiva, cinco a oito seções conforme os dados, identidade adaptada, textos revisados, contato, informações locais, SEO básico e publicação.
- Uma rodada consolidada de revisão como proposta. Registrar domínio em nome e conta do cliente; definir se o primeiro registro entra no preço ou é reembolsado. Renovação e hospedagem são responsabilidades do cliente, com termos explícitos. Delimitar correções da entrega e distinguir de novas funcionalidades, sem prometer suporte permanente.
- Blog, área de clientes, sistema de agendamento próprio e identidade de marca completa ficam como serviços adicionais.
- O piloto demonstra direção e qualidade; informações não confirmadas aparecem como pendências no painel interno. A publicação final depende da revisão do advogado.
- Meta experimental: até 10 minutos de trabalho humano por piloto qualificado; até 2 horas de finalização após receber os materiais. Medir antes de assumir viabilidade.

Conta operacional: tempo por venda = tempo dos pilotos / taxa de fechamento + finalização + atendimento + prospecção por venda. Exemplo hipotético: pilotos de 10 minutos com fechamento de 20% consomem 50 minutos por venda antes da finalização. Com 5%, consomem 200 minutos. A taxa de fechamento precisa ser observada, não presumida.

Margem de contribuição = preço recebido − impostos − taxas − custos variáveis − aquisição − custo das horas de execução. Incluir domínio se absorvido e tempo de entrega/correções no cálculo. Não há pacote recorrente proposto.

## 2. Diagnóstico da implementação

| Evidência | Consequência | Próxima ação |
| --- | --- | --- |
| `src/puck/config.ts` registra 24 componentes, compartilhados pelas três configurações | Há base reutilizável, mas catálogo disponível não significa combinação visual validada | Organizar por função e compatibilidade, com miniaturas e estados sem dados |
| A raiz do Puck tem valores padrão e renderização, mas não declara `fields` | A direção global não tem controles próprios nessa configuração | Expor tipografia, cores, densidade, geometria e imagem com limites úteis |
| `rootFromDocument` usa paletas fixas; `preparePuckData` reaplica essa raiz sobre propriedades salvas | Personalização global pode ser substituída ao preparar preview | Definir fonte única da configuração visual e persistir escolhas manuais |
| `resolveData` regenera listas de FAQ, etapas e áreas; imagem e CTA são somente leitura em vários componentes | Campos oferecidos no editor podem ser reconstituídos ou não permitir personalização | Separar preenchimento inicial, atualização dos dados e edição manual |
| A recuperação explícita em `preparePuckData` protege `headline` e `introduction` | Outros campos não têm a mesma proteção explícita | Cobrir todos os campos editáveis com política consistente de preservação |
| `retargetPuckData` troca tipos por função e reaproveita props; funções sem destino são omitidas | Há risco de incompatibilidade e perda silenciosa de conteúdo | Adaptadores por função, aviso de perdas e possibilidade de desfazer |
| Componentes ainda reutilizam classes e escopos das famílias antigas | Mistura pode manter dependências de CSS não evidentes | Auditar combinações reais, isolar estilos e remover dependências gradualmente |
| `PuckStudio` salva em uma chave de preview; há armazenamento de projetos separado | Fluxo de múltiplos clientes precisa de integração e recuperação verificadas | Persistência por projeto, versões, exportação/importação e backup |
| `projectSimilarity` compara o documento antigo por seções, variantes, cores e família | Pode não representar a semelhança do resultado atual no Puck | Calcular assinatura a partir da composição final e verificar screenshots |
| `content-strategy.ts` usa frases fixas e seleção parcialmente por hash; resolvers Puck também produzem textos próprios | Repetição editorial e decisões espalhadas | Centralizar um briefing editorial e gerar conteúdo antes da montagem |
| `generateStaticHtml` usa `renderToStaticMarkup` e não inclui scripts de interação | Igualdade visual do HTML não garante funcionamento de menus e seletores React após exportar | Exportar aplicação independente com JavaScript necessário ou implementar interações portáveis; testar o artefato entregue |

Não reescrever tudo. Preservar normalização, componentes aproveitáveis e renderização compartilhada de preview/exportação. Só retirar o legado quando as funções necessárias estiverem cobertas no fluxo principal.

## 3. Modelo de composição

Fluxo proposto:

`Lead → fatos e pendências → briefing → identidade + composição + mídia → conteúdo → documento Puck → revisão → piloto → confirmação → publicação`

Separar quatro objetos, mesmo que inicialmente persistidos juntos:

1. **Dados do escritório:** informações factuais com fonte, data e estado de confirmação.
2. **Briefing:** público, atuação confirmada, objetivo, tom e materiais disponíveis.
3. **Design:** direção visual, composição, tokens e seleção de imagens.
4. **Conteúdo e documento:** textos editáveis, seções, escolhas manuais e versões.

Prioridade dos valores: edição manual > conteúdo aprovado > sugestão gerada > padrão seguro. Atualizar dados importados deve mostrar o que muda e preservar substituições manuais. Registrar quais campos foram editados, sem depender apenas de detectar a última alteração do Puck.

Gerar novamente deve poder atingir apenas um trecho: título, seção, imagem ou proposta visual. Deve ser possível fixar elementos aprovados e desfazer a operação.

## 4. Direção visual e diversidade

Começar com três direções completas e duas composições por direção, aproveitando o que existe. Seis receitas precisam passar por comparação lado a lado; a quantidade sozinha não é critério de qualidade.

| Direção | Composição A | Composição B | Vocabulário visual |
| --- | --- | --- | --- |
| Editorial | Abertura tipográfica assimétrica, imagem lateral, seções em linhas | Imagem ampla, título deslocado, perfil em coluna estreita | Serif de contraste, espaço em branco, linhas finas, superfícies discretas |
| Humana | Imagem editorial própria com recorte orgânico, introdução curta, navegação por situações | Abertura textual e faixa de imagens próprias posterior, narrativa em blocos largos | Tons quentes, curvas pontuais, tipografia acolhedora, detalhes táteis |
| Institucional contemporânea | Grade assimétrica, apresentação do escritório, atuação em lista | Abertura escura, imagem arquitetônica opcional, sequência editorial | Sans precisa, escala tipográfica forte, contraste, planos e divisórias |

As direções não determinam especialidades jurídicas. A escolha deve considerar materiais, marca e público do escritório.

Decisões independentes: estrutura do hero, distribuição das colunas, largura e alinhamento, hierarquia tipográfica, proporção de imagem, ordem narrativa, densidade, superfícies, navegação, apresentação de atuação e fechamento.

Cores e cantos arredondados são acabamento. Trocar a receita precisa alterar a composição de forma perceptível mesmo em tons de cinza. Irregularidade pode vir de assimetria, enquadramento, recorte e ritmo; aplicar blobs indiscriminadamente cria outra repetição.

Cada receita deve especificar comportamento mobile próprio: ordem da imagem, corte, título, CTA e conteúdo reduzido. Desktop comprimido não conta como direção mobile.

Diversidade inicial: nos últimos dez pilotos, detectar repetição da combinação hero + ordem das seções + imagem + tipografia. Sugerir alternativa compatível, sem mudar aleatoriamente escolhas aprovadas. Comparação visual humana continua necessária.

## 5. Biblioteca e personalização

Prioridade de expansão: hero tipográfico sem foto; segunda apresentação de atuação; apresentação pessoal/institucional; fechamento sem mapa. Construir apenas o que falta às seis receitas.

Contrato por componente:

- função semântica, conteúdo aceito e campos editáveis;
- limites de título, itens e comprimento, com adaptação em vez de corte arbitrário;
- mídia opcional, proporções, ponto focal e versão mobile;
- estilos e identidades compatíveis;
- comportamento com dados incompletos;
- âncoras, acessibilidade e permissões de duplicação;
- conversão de conteúdo ao trocar por outro componente da mesma função.

Troca de componente deve preservar conteúdo semanticamente compatível. Se o destino não suporta parte dele, mostrar uma prévia da mudança e manter o original recuperável. Recalcular navegação quando seções forem removidas; impedir IDs duplicados.

Controles principais: texto, mídia, corte, posição, composição, densidade, contraste e escolha de variante. Detalhes avançados ficam recolhidos. Miniaturas devem mostrar o componente com os dados do projeto quando viável.

## 6. Imagem, copy e identidade real

**Mídia:** produzir imagens próprias para os pilotos, definindo tema, composição, iluminação, paleta, enquadramento e função na página. Usar imagegen para imagens raster e CSS/SVG para formas gráficas. Não coletar nem importar fotos do Google Maps. Guardar a origem dos assets e manter imagens ilustrativas distintas de fotos reais de equipe/escritório. A ausência de retrato do cliente não é um bloqueio.

**Acabamento:** biblioteca inicial de tratamentos fotográficos, recortes e proporções; compressão; tamanhos responsivos; ponto focal separado por viewport; carregamento diferido abaixo da dobra. Evitar que a foto principal seja um avatar pequeno ampliado.

**Copy:** responder quem atende, em que atua, onde e como acontece o contato. Usar fatos específicos e linguagem concreta. Exemplo de estrutura, condicionado à confirmação: “Atuação em direito de família em [cidade]” + apresentação das situações atendidas. Personalização não pode se resumir a substituir nome e cidade numa frase genérica.

Briefing editorial mínimo: público, áreas confirmadas, região, modalidade de atendimento, apresentação profissional, credenciais confirmadas, tom e objetivo do contato. Separar texto institucional de orientações jurídicas que exigem revisão própria.

Preferir uma página curta com informações reais a preencher oito seções com variações de “compreender o contexto”. Avaliações públicas não confirmam especialização, promessa de atendimento nem resultados.

Antes da publicação: confirmação de nome, registro profissional aplicável, áreas, contatos, modalidade, imagens e copy pelo advogado. A revisão editorial deve considerar as regras de publicidade aplicáveis; o detector atual por palavras não substitui essa avaliação.

## 7. Operação para pilotos e entrega

1. Importar e deduplicar a base; marcar desatualizados e encerrados.
2. Priorizar oportunidade comercial e suficiência de dados factuais separadamente. Não pontuar qualidade ou quantidade das fotos do Maps: as imagens serão produzidas internamente.
3. Produzir briefing curto, escolher receita e gerar conteúdo.
4. Revisar primeiro hero, mobile, contato e fatos; depois a página inteira.
5. Salvar piloto versionado e link de demonstração com expiração. Demonstração privada exige controle de acesso; `noindex` apenas reduz indexação.
6. Registrar manualmente apresentação, resposta, objeção e venda. Automatização de envio é uma etapa posterior, separada da geração.
7. Após fechamento, coletar materiais e confirmação, aplicar revisão consolidada e publicar.
8. Entregar domínio/contas sob controle do cliente, código, build, documentação curta e cópia de segurança. Encerrar a entrega com aceite e escopo de correção definido; evoluções são novas contratações.

Começar como ferramenta interna. Multiusuário, portal de cliente e infraestrutura SaaS não são pré-requisitos para validar a oferta.

### Entrega independente

- Preferir site estático com JavaScript apenas para as interações necessárias. O Puck fica na ferramenta interna; o cliente recebe o site publicado e o código correspondente.
- Entregar projeto individual com dependências e lockfile, assets autorizados locais, instruções de build e pasta publicável. Não enviar o gerador inteiro nem a base de outros clientes.
- Verificar funcionamento fora do Studio: menu mobile, acordeões, seletores, âncoras e contatos. A exportação HTML atual não inclui a execução das interações React.
- Não depender de `localStorage` do gerador, URLs temporárias, arquivos locais ou contas do vendedor. Evitar backend e formulário próprio no pacote inicial; contato por link reduz dependências operacionais.
- Usar repositório e hospedagem do cliente. Não prometer hospedagem gratuita vitalícia: planos e limites são do provedor.
- Vercel Hobby é limitado a uso pessoal não comercial; não serve como padrão gratuito para os sites vendidos. Se Vercel for escolhido, prever plano comercial pago pelo cliente.
- Cloudflare Pages é candidato a homologação para saída estática: a documentação apresenta plano Free e requisições estáticas gratuitas. Validar termos, configuração de domínio, recuperação da conta e processo de entrega antes de padronizar.

## 8. Skills e critérios de trabalho

Skills formalizam decisões e revisão; precisam conter exemplos aprovados e critérios observáveis. Instalar muitas skills genéricas não resolve a falta de direção.

Proposta de quatro skills específicas, a criar depois da aprovação dos primeiros exemplos:

- **Direção visual para advocacia:** briefing → referências comentadas, tokens, composição desktop/mobile, tratamento de mídia e restrições.
- **Copy com evidências:** fatos confirmados → textos por seção + pendências + associação entre afirmações e fontes.
- **Componentes Puck:** contrato → componente editável, estados sem dados, adaptação entre variantes e verificação de persistência.
- **Revisão de entrega:** projeto → relatório de identidade, mobile, conteúdo, contato e equivalência entre editor, preview e exportação.

Recursos disponíveis: Impeccable para direção e revisão visual; Copywriting, Copy Editing e Humanizer para redação e revisão; `piloto-advocacia` para o fluxo do projeto; `imagegen` para produzir imagens próprias; `browser:control-in-app-browser` para revisão no navegador. As skills e os quatro agentes já estão instalados; veja `FLUXO_AGENTES.md`. Curadoria visual e critérios próprios continuam necessários.

Não gerar fotos de supostos profissionais ou instalações do lead. Formas e detalhes simples devem usar CSS/SVG; não exigem geração de bitmap.

## 9. Sequência de entregas e critérios de aceite

| Etapa | Entrega | Critério para avançar |
| --- | --- | --- |
| 0 — Escopo e referência | Oferta de uma página; seleção de seis leads variados; três direções com exemplos comentados | Saber o que está incluído, quais fatos faltam e como avaliar o visual |
| 1 — Edição confiável | Fonte única de dados, campos editáveis, preservação de alterações e projetos versionados | Editar texto/imagem/cor/FAQ, trocar variante, salvar, reabrir e exportar sem perda inesperada |
| 2 — Diversidade visual | Três direções × duas composições; contratos dos componentes usados | Seis pilotos distintos lado a lado, incluindo pelo menos dois sem retrato, sem depender apenas de cor |
| 3 — Produção assistida | Briefing, mídia, copy, assinatura visual e geração parcial | Gerar dez pilotos em lote pequeno; medir mediana e p90 do tempo humano e causas de retrabalho |
| 4 — Entrega comercial | Exportação independente funcional, publicação na conta do cliente, domínio, código, backup e revisão final | Um projeto atravessa do lead até entrega real, com interações funcionando fora do Studio e sem dependência do vendedor |
| 5 — Validação | Apresentação comercial de um lote de dez a vinte pilotos | Medir resposta, fechamento, preço aceito, objeções, margem e revisões antes de ampliar investimento |

A seleção de leads e referências pode ocorrer enquanto se corrige a edição. Aumentar o catálogo antes de estabilizar persistência e compatibilidade amplia o retrabalho.

Casos obrigatórios de QA: nome longo, título longo, sem foto, sem avaliações, contato incompleto, uma e várias áreas; inserir/remover/reordenar/trocar; atualizar dados; desfazer; reabrir; trocar projeto. Verificar 390, 820 e 1440 px, teclado, foco, contraste, links, imagens e console. Executar testes de regressão orientados a essas falhas, aproveitando os existentes.

Indicadores: tempo humano por piloto e por venda, taxa de fechamento, custo variável, revisão por cliente, erros de edição, reutilização de frases e semelhança visual. Metas de tempo são hipóteses. Aprovação estética exige avaliação humana, além de testes automáticos.

## 10. Fontes consultadas e limites relevantes

- [Puck — Dynamic Props](https://puckeditor.com/docs/integrating-puck/dynamic-props): `resolveData` participa da resolução de propriedades; revisar seu uso ao preservar edições. Conferir APIs contra a versão instalada antes de implementar.
- [OAB — Provimento 205/2021](https://www.oab.org.br/leisnormas/legislacao/provimentos/205-2021): publicidade exige informações objetivas e verdadeiras e observa limites éticos. Revalidar regras e orientações aplicáveis na publicação; documentos de proposta de atualização não equivalem a norma aprovada.
- [Google Maps Platform — Termos](https://cloud.google.com/terms/maps-platform/pt-br): existem restrições de extração e reutilização de conteúdo. Identificar a origem e os termos aplicáveis à base já extraída; não assumir autorização de republicação de fotos e avaliações. Priorizar confirmação direta e materiais autorizados no conteúdo final.
- [Vercel — Hobby](https://vercel.com/docs/plans/hobby): plano restrito a uso pessoal não comercial.
- [Cloudflare Pages — Limites](https://developers.cloudflare.com/pages/platform/limits/) e [requisições estáticas](https://developers.cloudflare.com/pages/functions/pricing/): candidato para homologação de hospedagem estática em conta do cliente.

Decisões ainda abertas: custo inicial do domínio dentro ou fora dos R$ 1.000, extensão da rodada de revisão e correções de entrega, provedor homologado, direitos de uso dos materiais, referências estéticas aprovadas e dados mínimos para publicação. Público aberto a oportunidades e ausência de manutenção recorrente já foram definidos. As pendências não precisam impedir a correção da edição nem a elaboração dos seis pilotos de avaliação.
