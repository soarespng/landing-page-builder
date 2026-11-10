# Aceite visual — geração primeiro

## Resultado da revisão — 04/11/2026

O revisor independente confirmou oito achados resolvidos e, após correção específica, a remoção integral da placa duplicada de Felipe em 390px. Disposição ship limitada aos achados acompanhados; não é autorização de publicação.

QA atual PASS: VG e ACS em qa/final-verified; Felipe em qa/reviewer-confirmed. qa/map-verified preserva capturas com mapa pintado, mas seu resultado técnico FAIL ocorreu porque imagens lazy foram medidas antes de concluir. O QA agora espera conclusão após scroll antes de medir mídia. Capturas e falhas anteriores permanecem preservadas.

04/11/2026. **Não declarar READY por compilação, presença de mídia ou detector limpo.** O aceite depende de capturas reais, comparação com a Anna escolhida, correções e revisão explícita.

## Matriz de evidência

- Três projetos React independentes renderizados em 1440/768/390, com abertura e página completa.
- Anna escura/lavanda renderizada de cópia privada do original, sem alterar a referência.
- qa/initial preserva a primeira rodada; crítica independente marcou fix e recusou diversidade apenas cosmética.
- qa/final preserva a primeira confirmação das correções, incluindo mapas vazios e QA FAIL. onLoad e recursos carregados não foram chamados de pintura.
- qa/map-verified confirma tecnicamente o renderer raster após o embed canvas falhar no ambiente. Essa passagem adicional tem escopo de evidência/correção do mapa, sem nova busca de polimento visual.

## Critérios

Impacto e informação na primeira tela; identidade própria; integração de fotografia/tipografia/camadas; pertinência da mídia; mudança de densidade e topologia entre projetos; leitura e ação mobile; disponibilidade de imagens/mapa; foco, navegação e controle real; ausência de fatos profissionais inventados. Avaliação não usa quota de efeitos ou contagem de componentes.

A evolução material está no recorte fotográfico integrado de Família, palco panorâmico central da ACS e composição residencial com placa de leitura de Imobiliário. A primeira crítica mostrou que as versões iniciais ainda não bastavam como conjunto. O veredicto final deve ser lido no escopo dos achados corrigidos e não como certificação universal ou aprovação comercial.

## Limites preservados

Criação assistida local, não três chamadas autônomas da CLI. Nenhum retrato real autorizado foi fornecido. Imagens são ilustrativas e serviços são declarações das fontes; inscrição, condições de atendimento e revisão pelo responsável continuam pendentes. O provedor de mapas é externo e best-effort; pintura observada nesta captura não garante disponibilidade futura. Endereço/rota permanecem alternativos. Sem deploy, mensagem, imagegen ou contratação em nome do cliente.

Relatórios completos, hashes, capturas, diagnóstico de mapa e veredicto independente ficam em clients/_acceptance/visual-first-20261104-01/. Consulte também [GENERATION_ARCHITECTURE.md](GENERATION_ARCHITECTURE.md), [ART_DIRECTION_REPORT.md](ART_DIRECTION_REPORT.md) e [FACTORY_ACCEPTANCE.md](FACTORY_ACCEPTANCE.md).
