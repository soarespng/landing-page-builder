# Editor: catálogo e blocos internos

Atualizado em 18/09/2026.

O catálogo está organizado por função: estrutura, navegação, aberturas, apresentação, atuação, atendimento, avaliações, perguntas, localização e rodapés.

## Montar uma seção com elementos editáveis

1. Arraste **Seção flexível** para a página.
2. Arraste **Título**, **Texto**, **Imagem** ou **Botão / link** para dentro dela.
3. Use **Grupo de blocos** para reunir, por exemplo, título, texto e botão em uma coluna, com a imagem na outra.
4. Selecione cada elemento para editar tamanho, largura, alinhamento e espaço abaixo. Selecione a seção para ajustar colunas, largura máxima, fundo, respiro e alinhamento vertical.
5. Reordene os elementos arrastando-os. No celular, as colunas se empilham, os blocos ocupam a largura disponível e os títulos grandes são limitados a 42 px.

Posicionamento usa o fluxo da página e colunas; não é um canvas de coordenadas absolutas. As imagens permitem altura, foco, preenchimento e cantos. O caminho deve apontar para um asset próprio disponível no site; este campo não faz upload de arquivos.

As seções prontas continuam disponíveis e ganham **Tamanho e posição da seção**. Zero nos campos de largura e título mantém a configuração original. Elas não são automaticamente decompostas em elementos; para composição livre, use a seção flexível.

## Duas seções na mesma linha

Selecione cada seção e defina **Largura na linha (%; 50 = metade)** como **50**. Nas seções prontas, o campo fica em **Tamanho e posição da seção**. Duas seções consecutivas com 50% dividem a linha; também é possível usar 25% + 75%. A largura máxima em pixels permanece separada. No celular (até 700 px), cada seção ocupa 100%. O ajuste é numérico no painel, sem alças de redimensionamento.

Validado com edição no Puck, recarga, preview e HTML exportado em desktop/mobile: `npm run qa:layout`.

## Preservação e estilos

- Slots nativos do Puck armazenam os blocos internos, sua ordem e propriedades no documento. Backup e reabertura validam tipos e IDs também dentro dos grupos.
- Um documento sem seções pode ser recuperado por backup.
- Ações do editor usam estilos próprios. Estilos das três bibliotecas acompanham os componentes, sem depender exclusivamente da identidade da página.
- Projetos existentes não são regravados por esta mudança.

## Verificação

`npm test`, `npm run build` e `node scripts/qa-editor-layout.mjs`.

O QA usa um contexto temporário do Edge em `http://127.0.0.1:5199`, sem modificar arquivos de clientes. Verifica edição interna, recarga, backup, desktop/mobile e bibliotecas em outra identidade. Verifica separadamente texto, CSS e âncora do HTML exportado. Evidências ficam em `test-results/editor-layout/`, ignorado pelo Git.

Essa verificação da saída não conclui a exportação interativa de menus React das famílias antigas, pendente no plano geral.
