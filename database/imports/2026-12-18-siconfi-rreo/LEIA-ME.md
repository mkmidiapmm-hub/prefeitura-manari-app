# RREO do Siconfi: receitas 2023–2025 e despesas por função 2023–2026

Preparado pelo Claude em 18/12/2026. **Nada foi gravado no banco.** Todo registro entra como rascunho.

Fonte: API do Tesouro Nacional (Siconfi), Manari (IBGE 2609154), RREO do 6º bimestre de 2023, 2024 e 2025 e do 5º bimestre de 2026, anexos 1 e 2. O link de cada consulta está em cada registro.

## Arquivos

| Arquivo | O que é |
|---|---|
| `receitas-2023-2025-importacao.csv` | 65 receitas por espécie, no modelo do módulo `receitas`. Importar pela gestão (Receitas › Importar planilha): entra como rascunho. Validado com `prepareImport`: 0 erros, 0 duplicados |
| `despesas-por-funcao-2023-2026.csv` e `.json` | 298 linhas do Anexo 2 (totais, funções e subfunções). Aguarda o módulo `despesas_por_funcao`, a cargo do ChatGPT. **Não importar no módulo `despesas`** |
| `despesas-por-funcao-2023-2026-gestao.csv` | As mesmas 298 linhas no modelo do importador da gestão (Despesas por função e subfunção › Importar planilha): título por linha e link do Tesouro em "Fonte oficial". Validado com `prepareImport`: 0 erros, 0 duplicados |
| `controle.json` | Totais de controle por exercício e lista de problemas (vazia) |
| `rreo-anexo1-receitas.txt`, `rreo-anexo2-despesas.txt` | Dados brutos copiados da API, conferidos por soma de controle |
| `build.py` | Gera os arquivos acima: `python3 build.py <pasta>` |

## Totais de controle

Receitas (previsão atualizada / arrecadado até o bimestre). A soma das espécies é igual ao subtotal (III) do RREO:

| Exercício | Registros | Previsão atualizada | Arrecadado |
|---|---|---|---|
| 2023 | 21 | R$ 88.087.995,00 | R$ 75.733.687,14 |
| 2024 | 22 | R$ 95.040.568,00 | R$ 107.876.432,92 |
| 2025 | 22 | R$ 123.000.000,00 | R$ 125.153.290,27 |

Despesas, exceto intraorçamentárias. A soma das funções é igual ao total (I), e a de cada função é igual à de suas subfunções:

| Exercício | Dotação atualizada | Empenhado | Liquidado |
|---|---|---|---|
| 2023 (dez.) | R$ 81.782.717,40 | R$ 80.469.393,12 | R$ 79.981.137,63 |
| 2024 (dez.) | R$ 109.872.020,19 | R$ 105.768.782,05 | R$ 105.099.283,08 |
| 2025 (dez.) | R$ 119.105.066,89 | R$ 116.617.862,99 | R$ 114.016.612,99 |
| 2026 (out.) | R$ 138.668.300,00 | R$ 131.316.105,43 | R$ 114.978.864,09 |

## Cuidados

- Receitas: valores acumulados no ano. Espécie sem valor no RREO entra com 0, como nos 21 registros de 2026. Campos "Resumo" e "Fonte de recurso" ficam vazios: a fonte não traz.
- Despesas: `valor_pago` fica vazio, porque o Anexo 2 não traz o pago. Valor ausente na fonte fica vazio, não zero. `codigo_subfuncao` fica vazio (o Anexo 2 não traz o código). `codigo_funcao` segue a classificação funcional (Portaria 42/1999), conferida com os rótulos "FUxx" do próprio demonstrativo.
- Não somar níveis diferentes: `nivel_agregacao` = `total`, `funcao` ou `subfuncao`. As linhas `total` aparecem nas duas esferas, por isso `DESPESAS (INTRA-ORÇAMENTÁRIAS) (II)` está repetida.
- Esses totais não substituem empenhos, liquidações e pagamentos individuais (critérios 4.1 a 4.3 continuam dependendo da Contabilidade).
