# Rotina assistida de criação

O fluxo automático está em [PIPELINE_TERMINAL.md](PIPELINE_TERMINAL.md): `npm run pilot -- run --input caminho/cliente.json --client nome-do-cliente` chama o Codex CLI e entrega ao Puck após validação e revisão. As etapas manuais abaixo continuam disponíveis; `prepare` e `finalize`, isoladamente, não chamam modelos nem executam skills.

## 1. Preparar

```sh
npm run pilot -- prepare --input caminho/cliente.json --client nome-do-cliente
```

Uma base com vários registros exige `--business-id ID`. A rotina nunca seleciona silenciosamente o primeiro registro. Ela grava `entrada.json`, `briefing.json`, `pedido-criativo.md` e um `direcao.json` vazio em `clients/nome-do-cliente/`. Entrada diferente numa pasta existente é rejeitada para preservar o trabalho.

## 2. Criar a direção e os artefatos

Execute o pedido com piloto-advocacia, copywriting, copy-editing, humanizer, impeccable e imagegen conforme a tarefa. Registre os arquivos produzidos e apenas as skills realmente aplicadas na provenance do pacote. A existência dos arquivos é verificável; a execução das skills continua sendo uma declaração do autor.

Antes de escolher componentes, preencha `direcao.json`, com textos não vazios:

```json
{
  "concept": "Conceito específico do cliente",
  "heroLayout": "Estrutura da abertura e sua relação com a imagem",
  "narrative": "Sequência de assuntos e intenção de cada seção",
  "typography": "Famílias, contraste e hierarquia tipográfica",
  "media": "Imagens a gerar, enquadramento e autoria",
  "rationale": "Por que essas decisões atendem ao briefing",
  "difference": "Diferenças de composição e narrativa frente ao piloto anterior"
}
```

Produza `copy.md`, `direcao.md`, registro de imagens e `pacote-criativo.json`. Consulte `docs/PACOTE_CRIATIVO.md` para o contrato. Os caminhos de artefatos de provenance são relativos à pasta do cliente. Salve imagens em `public/`; fotos do extract não entram na apresentação. O conceito deve coincidir entre direção e pacote.

## 3. Finalizar para o Puck

```sh
npm run pilot -- finalize --client nome-do-cliente --family erica --package clients/nome-do-cliente/pacote-criativo.json
```

Famílias disponíveis: `erica`, `jonatas`, `leticia`. O pacote determina componentes, ordem, textos, imagens e tokens; a família inicializa os dados factuais. Não existe condição de código específica de cliente.

A finalização valida cliente, schema do pacote, arquivos de origem, imagens existentes e localização quando há endereço. Gera `piloto.json`, consumível pelo editor, e `manifest.json`. Imagens são incorporadas ao documento Puck como data URI para que esse arquivo seja portátil. Arquivos fora das pastas permitidas são rejeitados, inclusive links simbólicos que escapem delas.

## 4. Revisar o resultado

Importe `piloto.json` no Studio. Confira desktop/mobile, imagem, mapa real carregado, telefone, navegação, acordeões, edição e recarga. Compare composição e narrativa com o piloto anterior. Grave evidências em `clients/<cliente>/`; o manifesto inicialmente permanece `awaiting-browser-review`. Não testar toda a base para cada ajuste visual.

Esta rotina produz um piloto editável. Exportação independente, publicação e revisão profissional são etapas separadas; nenhum desses resultados é presumido pela validação estrutural.

### Editor e recuperação

A página inicial agora abre o Puck. Use **Abrir piloto** para carregar `piloto.json`. **Projeto salvo** alterna entre clientes; **Baixar backup** preserva o documento e as imagens incorporadas. As três novas aberturas compartilham o mesmo contrato: **Composição** troca a estrutura mantendo texto, imagem, contato e âncora. **Desfazer composição** altera apenas o tipo, preservando edições posteriores. Isso não implementa a conversão de todos os componentes históricos entre famílias.

Os resolvers do editor não reescrevem campos editados; o preenchimento factual ocorre durante a preparação do documento. Novos blocos devem ser preenchidos no editor. Cores e tipografia têm controles na raiz da página. Os arquivos de fontes e suas licenças ficam em `public/fonts/`.

Para reduzir o peso dos assets próprios antes de finalizar:

```sh
node scripts/optimize-pilot-assets.mjs public/images/generated/imagem.png
```

O comando usa um navegador instalado, gera uma cópia WebP e preserva o original. Defina `QA_BROWSER_CHANNEL` se não usar Edge. Imagens menores ajudam a respeitar a quota do armazenamento local; o backup em arquivo continua sendo a recuperação portátil.

### Verificação e galeria

```sh
node scripts/qa-pilot-workflow.mjs cliente-a cliente-b
node scripts/pilot-review-gallery.mjs cliente-a cliente-b
```

O QA usa `QA_URL` (padrão `http://127.0.0.1:5199`) e Edge em segundo plano. Abre os pilotos pela interface, edita título, troca e desfaz composição, recarrega, alterna clientes, verifica menu/FAQ, imagens, âncoras e Maps. Captura desktop, mobile e três aberturas em cinza. Resultados e galeria ficam em `clients/_comparacao/fluxo-pilotos/`. A galeria deve ser aberta pelo servidor local, não por `file://`.

As capturas completas podem apresentar lacunas de composição do iframe fora da viewport. Confira também os arquivos `*-mapa.png`, capturados com o mapa visível, e o relatório de carregamento.

## Comparar pilotos

```sh
npm run pilot -- compare --clients cliente-a,cliente-b
```

Lê apenas `piloto.json` dos clientes indicados e grava um relatório por pares em `clients/_comparacao/`. Compara tipos de componentes, ordem, abertura e headline. Trocas de cores mantêm o sinal de alta semelhança. Componentes e ordem diferentes são evidência estrutural, mas a diversidade visual continua dependendo das capturas e da revisão. Não há aprovação automática por uma pontuação.

A CLI executa os contratos e resolvers TypeScript pelo `tsx`, sem importar CSS de apresentação. Novos componentes precisam estar registrados na configuração Puck; seu CSS deve entrar pela aplicação Vite. A rotina não renderiza screenshot nem valida estilos durante a montagem.
