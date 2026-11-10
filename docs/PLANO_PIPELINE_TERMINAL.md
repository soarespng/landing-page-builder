# Pipeline de criação pelo terminal

Plano de execução — 21/09/2026. Pedido: criar com Codex antes de abrir o Puck e permitir seções 50% + 50%.

## Fluxo desejado

`JSON → seleção de um cliente → briefing → Codex CLI + skills → pacote criativo → validação e revisão → piloto.json → Puck → ajustes finos`

1. Corrigir o layout da página. Largura em porcentagem precisa ocupar uma fração da linha, não apenas encolher conteúdo dentro de um bloco de 100%. Duas seções de 50% compartilham a linha; celular empilha. Usar contratos e edição do Puck, mantendo compatibilidade com documentos existentes.
2. Disponibilizar `npm run pilot -- run --input arquivo.json --client slug`. Bases exigem `--business-id`. A entrada é selecionada localmente; somente o cliente escolhido chega à sessão criativa.
3. Verificar CLI, autenticação e skills. Herdar modelo/configuração local por padrão, sem escolher modelo automaticamente. Expor modelo/perfil somente como opções do operador.
4. Criar uma execução em `clients/<slug>/runs/<id>/`, com entrada, briefing, prompt, estado e logs. Não regravar uma execução anterior ou um piloto editado.
5. Executar `codex exec` com prompt por stdin, eventos JSONL e mensagem final em arquivo. Aplicar piloto-advocacia, copywriting, copy-editing, humanizer, impeccable e imagegen quando houver raster. A criação deve preceder a montagem e incluir revisão visual. Skills indisponíveis, imagem não gerada e revisão não executada são pendências, não sucesso.
6. Validar direção, pacote, proveniência declarada, arquivos e assets; finalizar pelo código compartilhado. A origem factual, citações e contatos permanecem rastreáveis. Revisão em navegador é uma etapa separada da validação JSON.
7. Executar revisão automatizada desktop/mobile do piloto e uma última revisão do Codex com as capturas. Estado final só é `ready` com todas as etapas concluídas. Em erro, manter arquivos e o motivo; `resume` retoma da etapa pendente.
8. Entregar caminho do `piloto.json` e link local para abrir essa execução no Puck. Ao reabrir o link, retomar edições já salvas dessa execução; jamais reaplicar silenciosamente o arquivo original.

## Implementação delimitada

- Layout: configuração Puck, controles, CSS e QA de largura/arraste, recarga, mobile e exportação.
- CLI: orquestrador Node sem shell interpolado, logs por etapa, timeout e exclusão mútua por execução.
- Artefatos: runs isolados; publicação do arquivo final somente após validação. Não publicar sites ou contatar clientes.
- Servidor local: leitura somente do piloto da execução indicada, sem endpoint genérico para arquivos; disponível apenas no desenvolvimento.
- Editor: carregamento por link com separação entre execuções e preservação dos ajustes.

## Critérios de aceite

- 50% + 50% na mesma linha, sem transbordamento; mobile em uma coluna; salvar/reabrir mantém a composição.
- Comando aceita caminho com espaços, rejeita ambiguidade de clientes e parâmetros inválidos.
- Ausência de login ou ferramenta retorna erro útil antes de declarar geração concluída.
- Falha da CLI, timeout, pacote inválido, asset ausente ou QA com erro não produz `ready`.
- `resume` reaproveita etapas concluídas e preserva logs de tentativas anteriores.
- Testes do orquestrador usam processo substituto explicitamente identificado; não contam como geração real de IA.
- Teste real do Codex é registrado separadamente e exige autenticação disponível.

## Referência verificada

CLI local: `codex-cli 0.154.0-alpha.6.2`. `codex exec --help` confirma stdin, `--json`, `--output-last-message`, `--sandbox` e `--cd`. Documentação: https://learn.chatgpt.com/docs/non-interactive-mode.

Implementação e resultados serão registrados em `docs/PIPELINE_TERMINAL.md`.
