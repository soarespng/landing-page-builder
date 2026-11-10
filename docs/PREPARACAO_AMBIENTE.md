# Preparação realizada em 16/09/2026

## Skills e agentes

Instaladas no projeto: Impeccable, Copywriting, Copy Editing e Humanizer. Commits, arquivos e checksums em `.agents/skills/sources.lock.json`; 78 arquivos externos verificados. Licenças preservadas. Referências a outras skills opcionais nos pacotes externos não significam que elas foram instaladas.

Criada a skill `piloto-advocacia` e os quatro papéis em `.codex/agents/`. O fluxo e os limites ficam em `AGENTS.md` e `docs/FLUXO_AGENTES.md`. Papéis próprios herdam o modelo/esforço da sessão. Disponibilidade na interface deve ser conferida na próxima interação, reabrindo a sessão se necessário.

Impeccable: launcher Windows verificado, `engine-probe` retornou `impeccable-engine 0.1.5`. O executável usa cache local do usuário; instruções e referências ficam no projeto. Não foram instalados hooks automáticos nem alteradas configurações globais do Codex.

## Limpeza

Retirados somente do índice Git, sem reescrita de histórico:

| Grupo | Arquivos |
| --- | ---: |
| node_modules | 6.745 |
| dist | 27 |
| Capturas/relatórios gerados em exports | 580 |
| Configuração temporária antiga do Vite | 1 |
| Total | 7.353 |

Preservados os 38 arquivos dos três projetos `exports/*-site/`, código, imagens, modelos e documentação histórica. Os relatórios/capturas antigos continuam disponíveis localmente e os scripts podem recriá-los. O histórico Git ainda contém versões antigas desses arquivos; a limpeza não reduz retroativamente o tamanho do histórico.

O dataset já existente na raiz foi preservado, pois há scripts QA que dependem do caminho. Dados novos de clientes devem ir em `clients/<id>/`, ignorado pelo Git. A cópia de segurança desses dados é separada do repositório.

Os links da antiga instalação de dependências estavam materializados como arquivos de texto no Windows. `node_modules` foi reconstruído com pnpm 10.34.5 e `--frozen-lockfile`, sem alterar manifesto ou lockfile.

## Verificações

- TOML dos quatro agentes válido; identificadores e instruções conferidos.
- YAML das cinco skills válido; fluxo próprio aprovado pelo validador de skill.
- Pacote Humanizer aprovado pelo validador do próprio projeto.
- Checksums dos 78 arquivos externos conferidos.
- `npm test`: todos os testes existentes passaram.
- `npm run build`: passou; o Vite mantém aviso de chunk maior que 500 kB. Não foi realizado trabalho de otimização nesta preparação.
- Build precisou executar fora da sandbox, que negava acesso do esbuild a um diretório pai.

Não houve alteração de interface nesta etapa, portanto não foi feita nova aprovação visual no navegador. O setup não corrige automaticamente as lacunas de personalização/exportação registradas no plano.

As alterações são locais, sem commit ou push. As remoções do índice já aparecem preparadas no Git; os arquivos novos devem ser incluídos junto delas ao registrar a preparação.
