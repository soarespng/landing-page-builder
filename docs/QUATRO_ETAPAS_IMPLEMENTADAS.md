# Fluxo criativo integrado — 16/09/2026

## O que foi entregue

1. **Rotina assistida única:** `pilot prepare` seleciona um cliente e prepara briefing/pedido; a sessão executa a criação com skills; `pilot finalize` aplica o pacote no Puck e incorpora as imagens no arquivo portátil. `Abrir piloto` carrega esse resultado diretamente. Não existe chamada automática de agentes pelo botão de importar dados.
2. **Direção antes da composição:** `direcao.json` exige conceito, abertura, narrativa, tipografia, mídia, justificativa e diferença frente ao piloto anterior. O pacote deve ter o mesmo conceito. Os artefatos identificam fatos, sinais, pendências e execução declarada das skills.
3. **Variedade estrutural:** três novas aberturas (editorial assimétrica, panorama e texto com faixa lateral), lista editorial e colunas narrativas. Campos de conteúdo/imagem/contato editáveis; duas opções tipográficas locais; controles de cores. Trocar as novas aberturas mantém os campos. Projeto por cliente, backup e desfazer composição preservando alterações posteriores.
4. **Revisão de saída:** dois clientes percorreram o mesmo fluxo sem condicionais ou componentes específicos de cliente. QA verificou edição real, recarga, troca de cliente, três composições, desktop/mobile, imagem própria, Maps, menu e FAQ. A comparação estrutural ignora cores e não substitui a revisão das capturas.

## Pilotos e evidências

- Ingrid Vieira: trabalhista, título dominante em Cormorant Garamond, conteúdo lateral e fotografia editorial de documentos. Copy anterior reaproveitada do artefato revisado; composição nova.
- Pamella Siqueira: imobiliário, título em Manrope, imagem panorâmica de arquitetura residencial gerada nesta execução, lista aberta e localização antes das perguntas.
- `clients/<slug>/`: fonte, briefing, copy, direção, pacote, `piloto.json`, manifesto e revisão.
- `clients/_comparacao/fluxo-pilotos/index.html`: galeria local com abertura no editor/preview, capturas, mapas e variações em cinza.
- `clients/_comparacao/fluxo-pilotos/relatorio.json`: PASS; zero erros JS, zero transbordamento horizontal, zero âncoras quebradas e Maps carregado nos dois tamanhos dos dois clientes.
- `npm test` e `npm run build` executados com sucesso. O bundle do editor mantém o aviso de tamanho acima de 500 kB.

As imagens próprias foram convertidas para WebP, mantendo as dimensões: documentos 95 KB e arquitetura 444 KB. Os pilotos portáteis ficaram aproximadamente 155 KB e 619 KB. Não foram usadas fotos do extract e não foi reprocessada a base inteira para o QA visual.

## Limites que continuam explícitos

O fluxo é assistido pelo Codex, com comandos de preparação/finalização; não é geração autônoma de IA dentro do aplicativo. A importação comum ainda pode produzir uma montagem base.

O catálogo agora oferece três novas aberturas e duas seções de conteúdo, não um conjunto ilimitado de designs. As seis capturas em cinza mostram três variações por cliente; não equivalem às seis composições completas de três direções previstas no plano maior.

A troca segura cobre as novas aberturas de contrato compartilhado. A conversão arbitrária entre famílias legadas, exportação independente com interações e empacotamento comercial continuam pendentes. O HTML estático existente não representa essa entrega comercial.

Os sites são pilotos: identificação profissional, serviços e dados devem ser confirmados antes de publicação. Nenhum site foi publicado e nenhum cliente foi contatado.
