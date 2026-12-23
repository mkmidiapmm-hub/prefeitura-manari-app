# Busca documental: procedimento de manutenção
A busca por registros permanece disponível independentemente do índice de PDFs. O índice
contém termos lexicais, não texto bruto. A consulta usa GIN e retorna a página de referência;
OCR sinaliza que o cidadão deve conferir o documento original.

## Lote inicial
Manifesto de páginas aprovadas: `indice-documental-lote-20261222.json`.
48 documentos, 1.252 páginas, das quais 11 OCR, em 22/12/2026. A revisão categorizou as
versões públicas de RREO e RGF como relatórios agregados; excluiu páginas de assinatura e
alertas. Cinco leis foram lidas individualmente. Os demais documentos permanecem pendentes.
Não se presume cobertura integral dos documentos por haver algum resultado.
Não se indexam protocolos, pacientes, cadastros privados ou anexos não revisados.

## Atualização
1. `python scripts/listar-documentos-publicos.py /tmp/manifesto.json` lista publicações
   próprias sem índice vigente. Use `--since AAAA-MM-DD` para focar em alterações recentes.
2. `python scripts/indexar-documentos-publicos.py /tmp/manifesto.json /tmp/revisao --modules leis rreo rgf --ocr --tessdata /caminho/tessdata`
   extrai texto, OCR em português quando necessário, calcula SHA-256 e sinaliza riscos.
   Ajuste módulos e limite do lote com base na autorização e na revisão.
3. Revise cada candidato. Exclua páginas de assinatura, identificação pessoal, dados
   de pacientes, bancários, protocolos, conteúdo fora do contexto público e OCR ruim.
   Um arquivo já publicado não é garantia de segurança. Nunca aprove todos automaticamente.
4. Gere manifesto de aprovação contendo id, SHA-256 e páginas explicitamente aprovadas.
   Use `scripts/preparar-indice-documentos.py` para gerar lotes SQL. Confira novamente
   SHA-256 e versão no banco. Publique em lotes pequenos somente após revisão.
5. Valide como `anon` com `portal_document_search_coverage()` e consultas reais, confira
   o PDF da página localizada e as permissões. Não altere os documentos originais.

A RLS exige registro publicado, módulo ativo, mesma URL e mesma data de atualização.
Alterações no registro e retirada da publicação invalidam o índice automaticamente.
Arquivos precisam usar URLs versionadas/imutáveis; se houver substituição no mesmo caminho,
atualize também o registro e refaça a revisão. Nunca publique texto bruto, resultados de OCR
não revisados ou SQL de carga contendo informações pessoais no repositório.

Fontes externas devem ser integradas por dados oficiais com revisão e deduplicação,
sem enviar consultas pessoais dos cidadãos a terceiros. A pesquisa não afirma consultar
dados em sistemas privados ou conteúdos que não estejam indexados.

## Segundo lote e anexos (22/12/2026)
`indice-documental-lote2-20261222.json`: nove PDFs, 20 páginas, sete por OCR.
A seleção priorizou trechos normativos e agregados de leis, PPA, LDO e LOA.
A revisão incompleta de um documento **não** significa que todo o PDF está indexado:
use `--all` e compare as páginas aprovadas nos manifestos ao retomar um documento parcial.
Os limites do extrator deixam os maiores PDFs de fora até processamento em partes.

A migração `database/portal-document-search-attachments.sql` (aplicar somente a um
banco com a versão inicial já instalada) amplia a chave por URL e página, mantendo
RLS e vínculo exato com o registro. Para anexos, somente linhas inteiras publicadas
no campo `documents` do módulo `prestacao_contas` podem ser indexadas; a retirada da
linha ou mudança da versão do registro invalida o resultado. Cada anexo tem título
e link próprios. Use `--attachments` na listagem; o manifesto de aprovação de anexo
deve incluir `source_url` e `source_label` exatos. Não aprove páginas automaticamente.
`indice-documental-anexos-lote1-20261222.json`: seis anexos de 2022–2023, dez páginas
de notas contábeis agregadas. O rodapé eletrônico de assinatura do TCE foi omitido
apenas do índice nas páginas explicitamente revisadas, sem alterar os originais.
