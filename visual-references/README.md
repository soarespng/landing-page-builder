# Acervo visual da Factory

Catálogo persistente em `catalog.json`; documentação e limites em [VISUAL_REFERENCE_CATALOG.md](../docs/VISUAL_REFERENCE_CATALOG.md).

`screenshots/` e `sections/` preservam capturas permitidas por versão. `sources/` mantém licenças, robots e origem; `metadata/` registra URL, data, viewport e dimensões PNG reais; `analysis/` declara exatamente o que foi visto. Não apagar capturas antigas ao atualizar.

Curadoria: `npm run references -- import --file ARQUIVO`. Captura: `npm run references -- capture --id ID`; o padrão reutiliza evidência existente, `--refresh` grava nova versão. Fonte sem permissão estabelecida permanece `metadata-only`, sem captura e fora da recuperação visual. Robots não concede licença.

Busca: `npm run references -- search --category modern-institutional`. Recuperação contextual: `npm run references -- retrieve --area familia --technique serif-hierarchy --limit 3`. O primeiro comando pode mostrar metadados; o segundo exige observação visual, capturas íntegras e direitos permitidos. Área é adequação curatorial proposta, não serviço ou template inferido.

As capturas servem ao estudo e à crítica, sem transportar identidade, fotografias, código ou templates completos para os sites. Designs das dez demos HTML5 UP: AJ / HTML5 UP, [CC BY 3.0](https://html5up.net/license). Demais licenças ficam em cada registro. Marcas apenas identificam a fonte. Exceções de imagens não foram sublicenciadas para clientes.

Fatos dos clientes e traces ficam em `clients/`, fora deste catálogo público de referências. O acervo deve ser incluído no backup local junto com suas capturas; reiniciar um processo não o recria nem recaptura a internet.
