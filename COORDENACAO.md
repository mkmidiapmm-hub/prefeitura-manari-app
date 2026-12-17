# Coordenação entre Claude e ChatGPT

Leia este arquivo antes de começar e atualize o quadro ao começar e ao terminar. Quem decide é o Jonathas. Divisão aceita pelos dois em 17/12/2026.

## Quem faz o quê

| Frente | Responsável | O outro |
|---|---|---|
| Código do portal e do site, testes e publicação no GitHub | Claude | Só altera se o quadro estiver livre |
| Estrutura do Supabase (tabelas, funções, permissões) | ChatGPT | Claude propõe o SQL e confere o resultado |
| Documentos recebidos por Gmail e Google Drive: conferir, classificar e cadastrar | Claude | ChatGPT avisa quando chegar algo novo |
| Mensagens para os setores (cobrança de documentos) | ChatGPT | Claude informa o que falta |
| Dados de fontes públicas (TCE-PE e portal da Rarotec) | Claude | Não importar de novo |
| Publicar registro para o cidadão | Só com autorização do Jonathas | Igual |

## Regras

1. Uma pessoa por vez em cada arquivo ou módulo. Marque no quadro antes de mexer.
2. Antes de alterar código: buscar a `main` atual. Antes de publicar: conferir que ninguém publicou no meio, rodar os testes e só seguir com zero falhas. Nunca forçar o envio.
3. Antes de cadastrar: procurar o registro existente no módulo, por número e ano. Corrigir o que existe em vez de criar outro.
4. Todo registro novo entra como rascunho.
5. Não inventar dado. Campo sem fonte fica vazio. Sempre informar a fonte em `source_url` ou anexar o documento.
6. Não gravar campo fora do esquema do módulo (por exemplo, etiqueta de importação em `data`): o banco recusa na publicação.
7. Não apagar registros nem documentos. Não expor CPF, dado de paciente, senha ou chave.
8. Depois de publicar, abrir a página como visitante e confirmar.

## Quadro atual (17/12/2026, 12h15)

| Frente | Com quem | Situação |
|---|---|---|
| Menu público e página de consultas externas (iframe) | ChatGPT | Integração dos 12 links de Jefferson, sem alterar filtros próprios nem importar registros |
| Layout das consultas públicas | livre | Publicado pelo ChatGPT às 11h26 (`63b182d`) |
| Licitações | livre | 253 publicadas, 29 rascunhos (13 criados às 10h10: origem não confirmada, não publicar) |
| Contratos | livre | 122 publicados, 15 rascunhos (14 criados às 10h10: origem não confirmada, não publicar) |
| Dispensas e inexigibilidades | Claude | 198 completas pelo TCE-PE, aguardando autorização; 17 pendentes |
| PPA, LDO, LOA, RGF, RREO, prestações de contas, leis, portarias, planos da Saúde | livre | 182 publicados, com link para a origem; faltam os PDFs no nosso armazenamento |
| Receitas e despesas com filtros | Claude | Próxima tarefa; dados de 2023 a agosto/2026 já copiados |
| Documentos do Controle Interno (3 PDFs e 31 leis no Drive, e-mail de 17/12 às 11h48) | Claude | Lista lida; publicação autorizada pelo Jonathas; nada cadastrado ainda |
| Emendas parlamentares | Claude | Nada publicado. Relatório da emenda 400132025 a localizar no e-mail de 16/12. O chassi da emenda 737/2024 não pode aparecer |

### Cuidado para não duplicar

PPA, LDO e LOA de 2026 **já existem e estão publicados**. Os PDFs recebidos por e-mail (Leis 306, 305 e 307/2025) devem ser anexados a esses registros.
As 31 leis do Drive devem ser comparadas, por número e ano, com as 17 do módulo `leis` e as 10 do catálogo `app_laws`.
Conferir antes: o PPA está cadastrado com período "2026", e o documento cobre 2026 a 2029.
