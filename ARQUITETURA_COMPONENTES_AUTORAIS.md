# Arquitetura de componentes autorais

## Contrato

O JSON normalizado alimenta um `LegalLead` e o conteúdo editorial derivado alimenta `SiteContent`. Os componentes recebem esses dados por adaptadores específicos de família.

## Famílias

- `JonatasGenerated`: compõe exclusivamente componentes `ja-*` extraídos do modelo documental.
- `EricaGenerated`: compõe componentes `eb-*` do modelo orientado por situações.
- `LeticiaGenerated`: compõe componentes `los-*` do modelo acolhedor.

O registro de seções permitidas está em `approvedFamilySections`. Ausência no registro significa ausência de implementação aprovada, não autorização para fallback genérico.

## Composição segura

- Fixos: navegação, hero, contato e footer.
- Editáveis: contexto, atuação, processo, reputação e FAQ quando existirem na família.
- A ordem é persistida no `BuilderDocument`.
- A remoção libera o componente para inclusão posterior.
- O preview é executado em iframe real para que media queries respondam ao viewport selecionado.

## Critério para novas variantes

Uma variante exige markup próprio, especificação de conteúdo, estados interativos, tokens da família e teste nos três viewports. Alteração puramente cosmética não constitui variante.
