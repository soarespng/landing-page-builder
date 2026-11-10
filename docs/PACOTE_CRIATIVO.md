# Do briefing ao Puck

O fluxo assistido tem duas execuções: agentes/skills produzem artefatos; o aplicativo importa e renderiza esses artefatos. O botão de importar dados do Maps não chama modelos nem skills.

## Fluxo disponível

O caminho recomendado agora é a [rotina assistida](FLUXO_PILOTO.md): preparar briefing, registrar direção, criar artefatos, finalizar e abrir `piloto.json`. O procedimento abaixo continua válido para importar um pacote em um projeto já aberto.

1. Importar o cliente e selecionar a família visual no Studio.
2. Produzir copy e direção com as skills aplicáveis. Gerar imagem com imagegen e salvá-la em `public/images/generated/` ou como raster embutido no pacote.
3. Criar `clients/<cliente>/pacote-criativo-v1.json`, conforme `CreativePackage` em `src/puck/creative-package.ts`. Registrar somente etapas realmente executadas em `provenance`; o aplicativo trata esses registros como declarações, não certificação.
4. Abrir o editor Puck e usar **Importar pacote criativo**. Cliente e família precisam corresponder à montagem aberta.
5. Conferir imagem, copy, seções, contatos, mapa e comportamento mobile; reabrir o editor para conferir persistência.

Contrato: `version:1`, `businessId`, `artDirection:{concept,notes?}`, `provenance:[{skill,status:'executed',artifact}]`, `root` opcional e `sections:[{type,id,props}]`. O pacote escolhe componentes, ordem e propriedades; defaults factuais são resolvidos antes da aplicação. Valida versão, cliente, componentes, IDs, tipos e caminhos de mídia.

O documento Puck salvo é a fonte dos blocos carregados. Resolvers preenchem dados na preparação; dentro do editor, os campos ficam sob controle do autor e não são recompostos. Cores e tipografia do pacote são preservadas no preview. A legenda identifica fotografia editorial como ilustrativa.

## Evidência: Ingrid Vieira

- Copy sobre salário, jornada e receio de procurar orientação, produzida com copywriting, copy-editing e humanizer.
- Direção registrada com impeccable; imagem própria gerada pela ferramenta imagegen integrada.
- Artefatos: `clients/ingrid-vieira/copy-v2.md`, `direcao-v2.md`, `imagem-v1.md`, `creative-content.json` e `pacote-criativo-v1.json`.
- Asset: `public/images/generated/labor-documents-editorial-v1.png`, consumido pelo campo de imagem da abertura editorial Warm. Nenhum código contém condição específica para a Ingrid.
- Importação pela interface, recarga do Puck, título/imagem/cor persistidos. Preview desktop/mobile sem overflow ou âncoras quebradas. Google Maps carregou ruas e marcador; capturas específicas da localização registram o resultado.
- Capturas/relatório: `clients/ingrid-vieira/criativo-v1/`.
- Teste: `npm run qa:creative`, Vite em `127.0.0.1:5199`; Windows com Edge usa `QA_BROWSER_CHANNEL=msedge`. Lê somente o cliente em `clients/ingrid-vieira/entrada.json`.
- `npm test` e build de produção passaram. Permanece o aviso conhecido de bundle acima de 500 kB. Detector visual identificou apenas a borda histórica na linha 132 de approved-mix.css, sem novas ocorrências nos controles do pacote.

## Mapas

Componente compartilhado aceita endereço e URL Google Maps de incorporação. Aceita `maps/embed?pb=...` fornecida pelo operador. Sem esse link, usa `maps?q=...&output=embed`, confirmada no navegador para o piloto. Essa alternativa não é a Embed API com chave e não garante disponibilidade futura. Endereço e rotas ficam fora do iframe para casos de bloqueio externo.

## Limites atuais

- Importar dados brutos ainda produz montagem base. O operador precisa produzir/importar o pacote criativo.
- Não há chamadas de IA dentro do aplicativo nem chave de API adicionada.
- A biblioteca recebeu três aberturas de estrutura distinta e duas seções de conteúdo, além dos controles anteriores. As seis composições completas de três direções ainda não foram construídas.
- O editor separa projetos, aceita backups e troca as novas aberturas preservando os campos. Trocar família ou remontar no gerador legado ainda pode substituir a montagem; a conversão entre todos os contratos legados continua pendente.
- Exportação independente ainda precisa empacotar assets e interações na Entrega 3. Imagens relativas precisam acompanhar o site exportado.
- Validação de schema do pacote não substitui revisão factual/profissional.
