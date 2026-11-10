# Geração visual primeiro

Direção vigente em 04/11/2026. A etapa atual prioriza demonstrar qualidade visual em landing pages de advocacia. Puck permanece arquivado; não há desenvolvimento de editor, compatibilidade com catálogo, propriedades editáveis ou conversão para documento de edição.

## Restrições realmente encontradas

O motor já gerava React/CSS independente. O problema não era um renderer Puck ativo. Permaneciam a obrigação de content.json, um arquivo CSS específico e instruções de edição futura. Também faltava um meio explícito de entregar mídia licenciada ao gerador antes da criação. As composições anteriores continuavam repetitivas apesar da liberdade técnica; remover um contrato não resolve sozinho o julgamento de arte.

Novas execuções têm contentMode free: App.tsx é o ponto de entrada do scaffold, e conteúdo pode viver em JSX, módulos TypeScript ou JSON opcional. Nenhum schema público, componente registrado ou arquitetura para edição futura é exigido. Projetos antigos preservam seu contrato JSON; não são migrados silenciosamente. O CSS pode ser organizado livremente em src/ ou junto aos componentes.

## Caminho mínimo

Briefing rastreável → mídia/referências disponíveis → direção de arte privada → React/TypeScript/CSS/SVG próprios → build independente → navegador real em 1440/768/390 → crítica de arte → correção delimitada → nova evidência → decisão humana/comercial antes de exportação/publicação.

O prompt exige decisões concretas sobre imagens, crop, camadas, hierarquia, transições, interação e movimento reduzido. Isso não cria uma lista de efeitos obrigatórios. Mapas, navegação e contatos podem ter implementação própria; LocationMap continua disponível, sem imposição de componente. React, CSS moderno, máscaras, gradientes, Grid/Flex e posicionamento controlado são aceitos. Motion continua opcional por versão exata quando autorizado/disponível. Não foi necessária dependência adicional nem Tailwind para estes estudos.

## Assets antes da criação

scripts/lib/visual-assets.ts recebe manifesto versionado por --visual-assets no prepare, ou visualAssets no job de lote. Cada arquivo exige caminho local no workspace, destino, autor, origem HTTPS, licença e URL, data, função, alt e tipo. Fotografia profissional exige declaração de autorização. O módulo valida o manifesto inteiro antes de copiar, recusa origem Maps/Street View/avatares, travessia de caminho e destinos repetidos. Não faz rede, edição de imagem ou geração paga.

VISUAL-ASSETS.json fica privado, com hashes dos bytes ingeridos e URLs locais; integra o hash da versão e snapshots. A verificação é de disponibilidade/proveniência declarada, não de titularidade jurídica. Fontes e licenças também podem ser fornecidas. Neste experimento, comentários de origem foram incorporados aos JPEGs sem mudar pixels; originais baixados continuam privados. O hash de ingestão é distinguido do hash do arquivo final com metadados.

A pesquisa/licenciamento é curadoria anterior à chamada de criação. Sem asset adequado, não inventar retrato, sede ou equipe. Imagem contextual recebe identificação ilustrativa. Ausência de dados mantém pendências privadas e impede liberação comercial; não autoriza fatos fictícios.

## Revisão e limites

QA técnico mede erros funcionais, mídia, overflow, links e sinais de acessibilidade. A revisão de arte usa capturas completas e decisões de direção. Não usa quantidade de fotos, SVGs ou componentes como score. As barreiras de arte, revisão profissional, proteção de dados/credenciais e autorização de publicação permanecem.

Não há loop pago automático. O experimento tem uma criação assistida local por cliente, crítica inicial e uma correção visual delimitada; uma falha real de pintura do mapa exigiu diagnóstico e confirmação técnica adicional preservada. Nenhuma criação externa, imagegen, deploy ou contato foi disparado. Isso não homologa a geração autônoma pela CLI nem um teto monetário para a sessão.

## Evidências

Testes incluem compilação real sem content.json ou styles.css obrigatórios e regressões do manifesto. Os três projetos usam o mesmo prepare/build/QA, sem condições por cliente/área no código de produção. Os arquivos de autoria do experimento ficam privados e não são templates da Factory. Veja [ART_DIRECTION_REPORT.md](ART_DIRECTION_REPORT.md), [VISUAL_ACCEPTANCE.md](VISUAL_ACCEPTANCE.md) e [FACTORY_ACCEPTANCE.md](FACTORY_ACCEPTANCE.md).
