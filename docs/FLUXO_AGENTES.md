# Uso das skills e agentes

## Pedido habitual

“Analise os dados em `clients/<id>/` e prepare um piloto seguindo o fluxo do projeto.”

Também é possível pedir apenas análise dos dados, copy, direção visual ou correção de componente. O agente mantém o escopo escolhido; uma análise não dispara uma implementação inteira.

A base fornece ramo, serviços, contatos, localização, reviews e fatos adicionais. Nós desenvolvemos copy, composição, identidade e imagens próprias. Fotos do Google Maps não são usadas nos pilotos e não entram como critério de priorização. Reviews apresentados como depoimentos mantêm o texto real, sem passar por reescrita de copy.

## Papéis

| Agente | Responsabilidade | Resultado |
| --- | --- | --- |
| Coordenador da sessão | Delimitar pedido, organizar evidências, integrar e verificar a entrega | Briefing e execução coerente |
| `copy_juridica` | Redigir e revisar com Copywriting, Copy Editing e Humanizer | Copy em português, fontes e pendências |
| `direcao_visual` | Usar Impeccable para propor composição e tratamento de imagem | Direção específica do cliente, desktop e mobile |
| `frontend_puck` | Implementar o escopo aprovado/solicitado na base React/Puck | Componentes e personalização persistentes |
| `revisao_site` | Conferir fatos, visual, fluxo de edição e entrega exportada | Problemas reproduzíveis e verificações executadas |

Copy e direção podem trabalhar em paralelo a partir do mesmo briefing. Frontend integra os resultados; revisão acontece depois. Evitar edições simultâneas nos mesmos arquivos. Os papéis herdam modelo e esforço da sessão.

## Instalação e descoberta

As skills ficam em `.agents/skills/` e os papéis nativos em `.codex/agents/`. Não é preciso buscar no GitHub a cada piloto. Elas devem ficar disponíveis na próxima interação; se a interface não atualizar a lista, reabrir a sessão. Em um ambiente sem agentes personalizados, o coordenador executa os mesmos papéis sequencialmente.

O fluxo próprio é `$piloto-advocacia`. As skills individuais também podem ser solicitadas pelo nome. As versões externas e licenças estão registradas em `.agents/skills/sources.lock.json`. Atualizações são deliberadas, não automáticas a cada geração.

O Impeccable inclui launcher e referências. O launcher Windows pode baixar seu executável na primeira execução; hooks automáticos são uma funcionalidade separada, não necessária para carregar as instruções. Não instalar plugins, outros provedores ou hooks globais como efeito colateral de usar uma skill.

## Critérios de entrega

- Informações confirmadas separadas de suposições; sem novas alegações sem fonte.
- Composição identificável e imagens próprias coerentes com o briefing, sem depender de fotos do Google Maps.
- Edições preservadas ao salvar/reabrir/trocar componentes.
- Desktop e mobile verificados quando houver implementação; registrar o que não foi testado.
- Exportação servida localmente, ou publicada quando autorizada, verificada separadamente do editor, inclusive interações.
- Código entregue individualmente, sem base dos demais clientes ou dependência do gerador.

## Documentos

`PRODUCT.md`: decisões comerciais e operacionais. `DESIGN.md`: estado visual e critérios. `PLANO_PRODUTO_SITES_ADVOCACIA.md`: backlog proposto. `ARCHITECTURE.md`: documentação da migração existente; seus checkpoints precisam ser confrontados com a implementação atual.

Referência do formato de agentes: https://learn.chatgpt.com/docs/agent-configuration/subagents
