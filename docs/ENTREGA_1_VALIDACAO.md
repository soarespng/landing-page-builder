# Entrega 1 — dados, seleção e apresentação

Validada em 16/09/2026. Este lote corrige a preparação do projeto; não representa um redesign nem execução automática de skills criativas.

Registro histórico: a decisão abaixo de remover iframe foi corrigida após orientação do usuário. O fluxo atual restaura Google Maps incorporado e permite importar pacote criativo com imagem própria, conforme [PACOTE_CRIATIVO.md](PACOTE_CRIATIVO.md).

## Alterações

- Importação de vários registros exige escolha explícita, com busca por nome, ramo e localização. Importação individual continua direta.
- Trocar cliente inicia nova montagem e limpa o ID de salvamento anterior. Abrir a tela de dados não sobrescreve o documento Puck com o demo.
- Briefing mostra fatos, fontes dos indícios, contato, localização, quantidade total/amostra de reviews e pendências.
- Nome anterior ao separador `|` vira sugestão de apresentação. Título original fica disponível para conferência.
- URLs de site, rede social, WhatsApp e agregador são classificadas. WhatsApp exige URL explícita da fonte; telefone sozinho produz ligação.
- Dados brutos são preservados, inclusive após troca da identidade. Fotos do extract, posts e avatares ficam fora dos campos de apresentação.
- Previews e HTML exportado também filtram imagens importadas de documentos Puck antigos. Conteúdo manual e imagens próprias não são removidos por essa migração.
- Heróis sem mídia aprovada usam composição textual. Removida imagem demonstrativa forçada da família editorial.
- Localização mostra endereço e acesso às rotas; as três famílias não carregam iframe automático, inclusive quando um documento antigo contém `mapEmbed`.
- Reviews preservam texto original, autoria e nota. Categorias continuam indícios, não confirmação de especialização.

## Evidência executada

- `npm.cmd test`: passou, incluindo as regressões novas de apresentação, localização, mídia em documentos antigos, exportação e contato.
- `npm.cmd run build`: passou. Continua o aviso de bundle JavaScript maior que 500 kB; divisão de código não foi escopo deste lote.
- `scripts/qa-data-import.mjs`: passou no Edge headless via Playwright. Importou os 54 registros, confirmou ausência de seleção automática e alternou três clientes sem misturar fontes. Reproduzível com o servidor em `127.0.0.1:5199`; no Windows com Edge, definir `QA_BROWSER_CHANNEL=msedge`.
- Seis previews Puck (três identidades, desktop 1440 e mobile 390): sem overflow horizontal, sem imagens importadas/demonstrativas, sem iframe externo, com telefone e links de rotas corretos na saída. Verificada preservação do payload ao voltar de Puck para Dados.
- Inspeção visual desktop/mobile; corrigido contraste do endereço no modelo Warm Burgundy. Segunda rodada confirmou o ajuste e preservação do dado bruto na troca de variante.
- Capturas e relatório detalhado em `clients/_qa-entrega1/`, ignorado pelo Git. Capturas anteriores da Ingrid preservadas em `clients/ingrid-vieira/` para comparação.
- Detector Impeccable: sem achados nos arquivos Puck alterados; os demais avisos reportados pertencem ao CSS histórico. O contexto PRODUCT.md foi reconhecido como formato antigo da skill; atualização de formato via `init` é opcional e não foi feita.

## Limites e próximos passos

- Skills instaladas não são chamadas pelo botão de importar. O Studio agora informa isso explicitamente.
- A copy ainda usa os padrões existentes. Posts e bios estão no briefing, mas a geração criativa e o consumo de seu pacote no Puck seguem pendentes.
- Ainda não foram produzidas imagens próprias para esse piloto. Ausência de imagens neste teste é uma etapa técnica, não a proposta visual final.
- A exportação teve sua política de mídia validada; interações do site independente continuam na Entrega 3.
- Links de rotas foram validados pelo destino/endereço na saída. Não houve navegação externa nem comprovação de disponibilidade do Google Maps em todos os ambientes.
- Compatibilidade de variantes, persistência completa e âncoras de seções omitidas continuam nas entregas 2–3.
- Nenhum deploy, contato com clientes, commit ou push neste lote.
