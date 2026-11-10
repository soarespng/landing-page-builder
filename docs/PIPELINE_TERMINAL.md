# Criar um piloto pelo terminal

Implementado em 21/09/2026 conforme [plano](PLANO_PIPELINE_TERMINAL.md).

```powershell
codex login
npm run pilot -- doctor
npm run pilot -- run --input "caminho/cliente.json" --client nome-do-escritorio
```

O comando usa a CLI instalada e sua autenticação/configuração. Não precisa colocar uma chave de API no frontend. Modelo e esforço não são escolhidos pelo gerador. Se quiser substituir a escolha local, passe `--model nome` ou `--profile perfil`.

Para uma base com vários registros, acrescente `--business-id ID`. A seleção acontece localmente, antes do Codex: somente o registro escolhido e seu briefing são indicados à sessão. A pipeline não transforma importação de dados em evidência de execução das skills.

## Etapas

1. **Prepare:** cria entrada, briefing, catálogo dos componentes com defaults factuais e prompt.
2. **Creative:** `codex exec` aplica piloto-advocacia, copywriting, copy-editing, humanizer, impeccable e imagegen. Produz textos, direção, assets e pacote criativo. Ausência de ferramentas ou execuções declaradas impede a finalização.
3. **Finalize:** valida pacote, direção e caminhos e incorpora imagens no `piloto.json`.
4. **QA:** inicia um Vite local temporário, se necessário, e usa navegador headless para desktop/mobile, imagens, mapa, links, FAQ e menu. Salva capturas e relatório. `QA_BROWSER_CHANNEL` seleciona o navegador; Windows usa Edge por padrão.
5. **Review:** outra chamada do Codex lê os artefatos e examina as capturas. Pode ajustar o pacote; nesse caso, a pipeline remonta, recaptura e pede nova revisão. Até duas passagens por execução/retomada. Falhas e revisão incompleta não viram aprovação.
6. **Ready:** emite o arquivo final e o link para ajustes finos no Puck. Isso não representa publicação, conformidade jurídica ou exportação comercial pronta.

As chamadas usam stdin e argumentos separados, sem interpolar JSON em shell, com sandbox `workspace-write`, logs JSONL e mensagem final em arquivo. Não usam bypass de permissões. Se a CLI não puder executar alguma ferramenta nesse ambiente, a execução fica com erro explícito.

## Onde ficam os resultados

```text
clients/<cliente>/runs/<execucao>/
  entrada.json                 # só o cliente escolhido
  briefing.json / briefing.md
  catalogo.json
  copy.md
  direcao.md / direcao.json
  imagens.md / assets/
  skills.json                  # declarações de execução, não certificação
  pacote-criativo.json
  criacao-*.jsonl               # eventos da CLI
  revisao-*.jsonl
  qa/desktop.png / mobile.png / report.json
  revisao.md / revisao.json
  piloto.json / manifest.json / pipeline.json
```

Cada `run` cria uma nova pasta. Um piloto anterior ou suas edições no editor não são sobrescritos. Assets dessa execução usam caminhos `assets/arquivo.webp` no pacote e são incorporados ao finalizar. Os artefatos identificáveis continuam ignorados pelo Git.

## Abrir no Puck

O comando imprime um link com cliente e execução. Inicie o editor na porta indicada:

```powershell
npm run dev -- --port 5199
```

Abra o link impresso (`http://127.0.0.1:5199/?pilot=cliente&run=execucao`). Se o Vite escolher outra porta, substitua a porta no link. Também pode usar **Abrir piloto** com o `piloto.json` da execução.

O link lê apenas execuções `ready` pelo servidor de desenvolvimento. Não existe esse endpoint no site exportado. Ao reabrir, o editor prefere as edições locais já salvas daquela execução. Execuções distintas do mesmo escritório são projetos separados; use **Baixar backup** para guardar ajustes fora do navegador.

## Preparar sem gastar uma geração

```powershell
npm run pilot -- run --input "cliente.json" --client escritorio --dry-run
```

Prepara os arquivos e o prompt sem chamar Codex, imagegen ou revisão. Estado `planned`, nunca `ready`. Use o ID emitido para retomar.

## Consultar e retomar

```powershell
npm run pilot -- status --client escritorio --run ID
npm run pilot -- resume --client escritorio --run ID
```

Retoma a criação pendente, preserva logs e reaproveita artefatos concluídos. Sempre remonta e recaptura um piloto em retomada antes da revisão, incluindo correções manuais dos arquivos. Execução já `ready` não gera novamente; para nova proposta, use `run`.

O limite por chamada Codex é 30 minutos, ajustável por `--timeout-minutes 60` (1–180). Interrupção mantém os arquivos. Se o terminal for encerrado abruptamente, pode sobrar `.pipeline.lock`: verifique o PID registrado e só remova esse arquivo depois de confirmar que o processo terminou.

`CODEX_BIN` aceita caminho absoluto para um executável Codex ou o `codex.js` da instalação npm. `--url http://127.0.0.1:PORTA` permite usar um Vite já em execução durante o QA. Servidores remotos não são aceitos pelo QA.

## Validação registrada

- Testes de preparação/finalização reais com dados sintéticos, CLI/revisão substituídas explicitamente por doubles: sucesso, falha, retomada sem reenviar input, isolamento, skill ausente e dry-run.
- Navegador real: abertura por link, execução incompleta bloqueada, separação de execuções e preservação de edição ao voltar ao link.
- Runner de QA executado em navegador sobre piloto sintético, desktop/mobile. Isso valida o runner, não uma criação real de IA.
- Layout percentual: 50% + 50% no editor, preview e HTML; 100% empilhado no celular.
- `npm test` e `npm run build` são as verificações do projeto.

**Limite desta validação:** a CLI local retornou `Not logged in`. Não foi executada uma geração real de copy/imagens pelo Codex CLI nesta entrega. Faça `codex login` e o comando `run` para validar esse trecho com a conta e as ferramentas disponíveis. A imagem integrada desta sessão não implica que a CLI tenha a mesma ferramenta instalada.

Referência oficial usada para a integração: [Codex em modo não interativo](https://learn.chatgpt.com/docs/non-interactive-mode).
