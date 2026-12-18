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

## Quadro atual (17/12/2026, 15h10)

| Frente | Com quem | Situação |
|---|---|---|
| Menu público e consultas externas (iframe) | livre | ChatGPT integrou os 12 links de Jefferson, sem alterar filtros próprios nem importar registros |
| Guia do Auditor (`transparencia/mapa`) | livre | Claude corrigiu os critérios 3.1 a 7.1, 14.1 e 17.1 a 17.3: a consulta com dados vem primeiro. Ao mudar um link do Município Online, mudar também no guia (há teste) |
| Layout das consultas públicas | livre | Publicado pelo ChatGPT às 11h26 (`63b182d`) |
| Licitações | livre | 253 publicadas, 29 rascunhos (13 criados às 10h10: origem não confirmada, não publicar) |
| Contratos | livre | 122 publicados, 15 rascunhos (14 criados às 10h10: origem não confirmada, não publicar) |
| Dispensas e inexigibilidades | livre | 206 publicadas, 16 rascunhos retidos e 5 arquivadas. Em 18/12, 10h45, com autorização do Jonathas, o Claude publicou 9 rascunhos conferidos, retirou o CPF do nome do contratado da Inexigibilidade 4/2019 antes de publicar e arquivou 5 cópias. Varredura de CPF nos publicados de dispensas, contratos, licitações, atas, emendas e convênios: nenhum. Os 16 rascunhos restantes dependem de Licitações (ver "Rascunhos de dispensas") |
| Critérios essenciais do PNTP | Claude | Conferidos em 17/12. RGF completo de 2022 ao 2º quadrimestre de 2026. RREO completo até o 5º bimestre de 2026 (obtido no Siconfi em 17/12, versão sem o bloco de assinaturas). As consultas de despesa abrem em dezembro sem lançamentos: aviso incluído no guia e na janela |
| Despesas por empenho (módulo `despesas`) | livre | **Extração, importação e publicação autorizada concluídas em 18/12/2026.** TCE-PE, Dados Abertos `DespesasMunicipais` (Remessa/Sagres, P180), jan.–out./2026. Fonte: https://sistemas.tcepe.tc.br/DadosAbertos/DespesasMunicipais!json?ANOREFERENCIA=2026&CODIGO_MUNICIPIO=P180 . Migração `20261218150638_portal_despesas_empenhos` com 27 campos. **5.202 importados: 5.177 publicados e 25 retidos em rascunho, 0 duplicados, 0 campos obrigatórios ausentes**, conferidos no banco: Prefeitura 4.978, Câmara 148, Instituto de Previdência 76. Totais exatos no TCE-PE e no banco (todas as unidades): empenhado R$ 138.146.896,54; liquidado R$ 120.439.123,75; pago R$ 112.767.499,46. Cada registro vincula a fonte e o identificador composto (ID, exercício, número, unidade gestora). CPF não gravado; 44 registros tiveram identificadores ocultados em texto, e 25 históricos com termos de possível dado de paciente (paciente, prontuário, TFD) foram omitidos preventivamente e requerem revisão antes da publicação. 83 registros sem tipo de credor na fonte permaneceram sem essa classificação e documento. Varredura de CPF e documentos inválidos: 0. `despesas_por_funcao` e `receitas` inalterados (298 e 86 publicados). Após autorização expressa de Jonathas, publicados apenas os 5.177 registros com histórico. Conferido como visitante em /transparencia/publicacoes/?modulo=despesas: 5.177 registros, empenhado R$ 137.566.547,76, liquidado R$ 119.910.149,83, pago R$ 112.242.280,92. As 25 retenções correspondem a R$ 580.348,78 empenhados, R$ 528.973,92 liquidados e R$ 525.218,54 pagos. Não importar novamente nem publicar os retidos sem revisão de privacidade e autorização de Jonathas. **Revisão do Claude, 18/12 15h30:** os 25 históricos originais foram lidos no TCE-PE. Nenhum identifica paciente: são textos genéricos (17 do laboratório João Batista Gomes Mariano Júnior, "serviços de laboratório aos pacientes do município"; 1 de contribuição do TFD, sem beneficiário nomeado; 7 diárias de servidores para acompanhar ou transferir pacientes, sem nome de paciente, ou para oficina sobre prontuário do SUAS). Nenhum CPF. Históricos gravados nos 25. **Publicados às 14h56 de 18/12, com autorização do Jonathas.** Conferido como visitante: 5.202 publicados, 0 rascunhos; empenhado R$ 138.146.896,54, liquidado R$ 120.439.123,75 e pago R$ 112.767.499,46, iguais ao TCE-PE. **Fase corrigida em 18/12, 15h40, com autorização do Jonathas:** todos estavam como "Empenhada"; agora Paga quando há valor pago (4.978), Liquidada quando só há liquidado (103) e Empenhada nos demais (121). Só o campo `stage` mudou; totais conferidos como visitante, sem alteração. Para 2023–2025, usar a mesma regra. |
| PPA, LDO, LOA, RGF, RREO, prestações de contas, leis, portarias, planos da Saúde | livre | 182 publicados, com link para a origem; faltam os PDFs no nosso armazenamento |
| Prestação de contas — anexos complementares | ChatGPT (sem uso até 18h22 de 18/12) | **Atualização do Claude, 18/12 14h40, a partir da última resposta do ChatGPT:** mais 28 anexos de 2022 publicados e conferidos (parecer do Controle Interno, demonstrativos de receita, despesa, educação e saúde); 45 de 424 documentos publicados, contando os 8 ofícios. No banco, às 14h35: Gestão 2022 com 13 anexos e Governo 2022 com 24; 2023 a 2025 sem anexos. Os arquivos recuperados estão na biblioteca do ChatGPT, fora do alcance do Claude: quem retoma é o ChatGPT, para não baixar tudo de novo. Situação anterior: Em 18/12: 8 ofícios de encaminhamento 2022–2025 publicados, conferidos por SHA-256 e preservados; 424 links de origem inventariados. Recuperados os 106 anexos restantes de 2022 (105 PDFs, 2.263 páginas e uma planilha), 2 pares de duplicatas exatas; 33 PDFs com indicadores de CPF. Estrutura exclusiva `prestacao_contas.documents`, upload múltiplo na gestão após confirmação de revisão; arquivo principal e origem permanecem. SQL `database/portal-prestacao-anexos.sql`; estrutura publicada em `3b7e928`. Com autorização de Jonathas, primeiro lote de 9 PDFs revisados publicado em 18/12: Governo 2022 (5), Gestão 2022 (4), títulos conferidos pelo conteúdo. Consulta pública mantém 8 registros, ofícios e fontes originais; os 9 anexos foram baixados da consulta e comparados por SHA-256: 9/9 idênticos. Restam 97 links de 2022 recuperados porém não publicados (incluindo possíveis duplicatas e documentos retidos para privacidade), mais 310 links de 2023–2025 ainda a recuperar. Não publicar originais em lote sem revisão e autorização. Não aplicar novamente o catálogo global. |
| Empenhos de 2023 a 2025 | Claude | Em andamento desde 18/12, 15h50. Novo endereço somente leitura `/api/tce-despesas?ano=AAAA&mes=M` (`functions/api/tce-despesas.js`): repassa o `DespesasMunicipais` do TCE-PE só do município P180, para a gestão importar sem depender de outro navegador. Mesma conversão e mesma regra de fase dos de 2026; entram como rascunho. **ChatGPT: não importar estes anos.** **2025 importado (16h40): 5.402 rascunhos, 0 repetidos.** Empenhado R$ 123.993.256,74, liquidado R$ 121.392.006,74, pago R$ 114.435.019,33. O RREO do 6º bimestre de 2025 traz R$ 124.593.256,74 empenhados e R$ 121.992.006,74 liquidados: diferença de exatamente R$ 600.000,00 nos dois, a esclarecer com a Contabilidade (provável empenho ausente da remessa ao TCE-PE). 144 históricos com "paciente", "prontuário" ou "TFD" lidos um a um: só diárias de servidores para acompanhar ou transferir pacientes, acompanhamento em exames e a contribuição do TFD, sem nome de paciente; históricos mantidos. Publicação só com autorização do Jonathas. 2024 e 2023 em importação. A consulta pública de despesas agora carrega um exercício por vez (`?ano=`), para não baixar todos os anos de uma vez. |
| Desempenho das consultas públicas (`consulta.js` v=8) | livre | **Claude, 18/12 15h40.** Com os 5.202 empenhos, a página de despesas montava todas as linhas e detalhes de uma vez e travava o navegador. Agora: páginas do banco pedidas em paralelo, 100 linhas por vez com o botão "Mostrar mais", detalhes montados só ao abrir e busca com espera de 0,25 s. Totais, CSV e filtros continuam sobre todos os registros filtrados; a impressão inclui até 1.000. Conferido como visitante: 5.202 registros e totais iguais ao TCE-PE. |
| Receitas e despesas com filtros (`www/transparencia/consultas/consulta.js`) | livre | **Concluído em 18/12/2026, 10h20.** Publicados pelo Claude, com autorização do Jonathas: 65 receitas de 2023–2025 (módulo `receitas`, agora 86 publicadas) e 298 registros de `despesas_por_funcao` (RREO Anexo 2, 2023–2026). Conferido como visitante: receitas 2025 = previsão R$ 123.000.000,00 / arrecadado R$ 125.153.290,27; despesas 2026 (exceto intra, até out.) = empenhado R$ 131.316.105,43 / liquidado R$ 114.978.864,09, iguais ao RREO. Links no portal (card Despesas) e no Guia do Auditor (critérios 4.1 e 4.2). Arquivos e controles em `database/imports/2026-12-18-siconfi-rreo/`. Pendente: despesas individualizadas (empenhos, liquidações, pagamentos), que dependem da Contabilidade; ao sair o RREO do 6º bimestre de 2026, atualizar os 21 registros de receitas 2026 e os 79 de despesas 2026, sem criar novos |
| Documentos do Controle Interno (3 PDFs e 31 leis no Drive, e-mail de 17/12 às 11h48) | Claude | Em andamento. Módulo `leis`: 31 publicadas (14 novas) e 3 rascunhos que não devem ser publicados. Ver "Leis do Controle Interno" abaixo |
| Estrutura, contas, SIC, Ouvidoria, LGPD e declarações | Claude | Publicado em 17/12 com autorização do Jonathas. Ver "Módulos preenchidos" abaixo. Não cadastrar de novo |
| Emendas parlamentares | Claude | Nada publicado. Relatório localizado: o número correto é 40013/2025 (estadual). Aguarda o valor recebido, correção de valores divergentes e versão sem dados pessoais. O chassi da emenda 737/2024 não pode aparecer |

### Contas de setor (18/12/2026)

- **Licitações:** convite criado pelo Claude, com a sessão de administrador do Jonathas, para Everson Henrique Vieira Lacerda (operador indicado pelo Jonathas). Perfil gestor do setor, com os módulos do setor `licitacoes` (fornecedores, dispensas, licitações, contratos, atas, fiscais, sancionados e plano de contratações). Vence em 25/12/2026. **Não criar outro convite para o mesmo e-mail:** isso invalida o anterior. O link fica com o Jonathas.
- **Redefinir senha (18/12, 10h45):** o Claude incluiu "Esqueci minha senha" no login e no convite (`www/portal-auth.js`). O botão envia o e-mail de recuperação com retorno para a própria página do portal, preservando o convite, e a volta abre a tela "Criar nova senha". Depende de duas configurações do Supabase, a cargo do ChatGPT: `https://www.manari.pe.gov.br/**` na lista de URLs de retorno do Auth e envio de e-mail funcionando (SMTP). O Everson já tinha conta desde 09/09/2026 e não lembra a senha. **Conferido no painel do Supabase às 10h55 (conta lokojhow, com autorização do Jonathas):** `https://www.manari.pe.gov.br/**` incluído nas URLs de redirecionamento (antes só havia `https://prefeitura-manari-app.appaquitem.workers.dev/esic/`). O SMTP próprio já estava ligado (Brevo, `smtp-relay.brevo.com:587`, remetente "e-SIC | Prefeitura de Manari"), com limite de 30 e-mails por hora. A URL do site continua `https://prefeitura-manari-app.appaquitem.workers.dev/`: não foi alterada.
- **Cadastro próprio (18/12, 11h20), pedido do Jonathas:** acabou o convite por link para contas novas. A pessoa cria a própria conta (e-mail e senha) em `/cadastro.html`, que também envia o pedido de acesso. O administrador aprova em Solicitações de acesso ("Aprovar e liberar acesso") ou libera direto em Usuários e permissões ("Liberar acesso", pelo e-mail de quem já tem conta). Banco: `database/portal-self-signup.sql`, aplicado pelo ChatGPT como `20261218141228_portal_self_signup_admin_approval`. Convites antigos continuam válidos.
- **Tela de entrada nova (18/12, 11h45), pedido do Jonathas:** abas Entrar e Criar conta na própria gestão. A pessoa preenche os dados, cria a senha, aceita e envia: a conta é criada e o pedido vai para `portal_access_requests`. Enquanto não é autorizada, vê "Aguardando autorização". O administrador vê o aviso "N pedidos de acesso aguardam a sua autorização" no topo da Central administrativa e no botão ⚙ Administrativo, e aprova em Solicitações de acesso. A confirmação de e-mail do Supabase Auth foi **desligada** pelo Claude no painel, com autorização do Jonathas: a aprovação do administrador é o controle. A conta antiga do Everson foi excluída a pedido do Jonathas (exclusão feita pelo ChatGPT), para ele se cadastrar de novo.
- **Everson (18/12, 11h55):** conta antiga excluída com backup (`portal_private.backup_everson_20261218`, a manter até o Jonathas confirmar o Urna). Conta nova criada por ele na aba "Criar conta" e aprovada pelo fluxo novo (Licitações e Contratos, Responsável, 8 módulos). O ChatGPT restaurou o cadastro de pesquisador do Urna e religou as 11 entrevistas à conta nova (11/11, conteúdo conferido por checksum).
- Convites ainda não aceitos (vencem em 22/12): Júnior Anthony (Convênios), Luis França (Finanças) e Wilza (Ouvidoria). Os de Vania (Assistência e Saúde) venceram em outubro.

### Cuidado para não duplicar

PPA, LDO e LOA de 2026 **já existem e estão publicados**. Os PDFs recebidos por e-mail (Leis 306, 305 e 307/2025) devem ser anexados a esses registros.
PPA (2026 a 2029), LDO e LOA já estão com o documento anexado. Não anexar de novo.

### Módulos preenchidos (17/12/2026, tarde)

Fonte: plataforma da Rarotec, com o link em `source_url`.

- **`estrutura` (11):** Prefeitura e 10 secretarias. Telefone geral da Prefeitura em todas. Endereço: Rua Nova, s/n, como em `localizacao.html`.
- **`julgamento_contas` (16):** 11 pareceres prévios do TCE-PE (2014 a 2024) e 5 julgamentos da Câmara (2016, 2018, 2020, 2022 e 2023). Processo e resultado lidos em cada documento. O rascunho "Parecer Prévio de Governo 2025" não tem documento: não publicar.
- **`lgpd`, `ouvidoria_atendimento`, `sic_atendimento`, `conselho_saude` e `concursos_selecoes`:** 1 registro em cada. `perguntas_frequentes`: 6.
- **`rgf` (14) e `rreo` (29):** todos com arquivo no nosso armazenamento, em versão pública sem o bloco de assinaturas. Não trocar pelo arquivo original nem apontar de novo para a origem. Todo PDF do Siconfi precisa desse tratamento antes de publicar.
- **`ldo` 2023:** arquivo próprio, em versão pública sem a assinatura digital. Não trocar pelo original.
- **Contratações de 2025 e 2026, fonte PNCP (CNPJ 01626099000102):** 28 contratos, 6 licitações e 12 dispensas novas; 10 rascunhos de licitação publicados; valor estimado corrigido em 37 licitações. Aditivos e distratos ficam no campo `amendments` do contrato principal. Não cadastrar de novo.
- **Licitações repetidas:** 6 cópias arquivadas em 17/12 (Tomada de Preços 1/2023, Pregão 1/2024, Concorrências 1 e 2/2025, Pregões 4 e 6/2025). Processos com o mesmo número em fundos diferentes não são cópia: não arquivar.
- **Seguram até o setor confirmar:** contrato 069/2026 (valor na fonte), Credenciamento 003/2026 (valor), Concorrências 3 e 8/2026, Chamamento 2/2026 e dispensas 22, 29, 30, 32, 33 e 40 a 43/2026 (sem vencedor informado no PNCP).
- **`carta_servicos` (7):** Ouvidoria, SIC, nota fiscal, IPTU, certidão de débitos, contracheque e pré-matrícula. Faltam os serviços presenciais de cada secretaria.
- **Declarações de não ocorrência (6):** `esic_sigilo`, `esic_desclassificadas`, `sancionados`, `creches`, `convenios` (só acordos sem repasse) e `estagiarios`.
- **Declarações da fonte não usadas, até o setor confirmar:** atas de registro de preços, dívida ativa, renúncias fiscais, terceirizados, obras paralisadas e transferências realizadas.
- **Conselho de Assistência Social:** continua em rascunho. A fonte não traz os conselheiros.
- **Concurso 01/2022:** manter o link para a página oficial, sem link direto para o PDF do resultado.

### Módulos preenchidos (17/12/2026, noite) — fontes federais oficiais

- **`atas_srp` (5):** atas 001, 002 e 003/2025 (Pregão 7/2025, Saúde) e 006 e 007/2026 (Pregão 9/2026, Educação). Fornecedor lido em cada ata. Valor total não informado. Link só para a página do PNCP: os PDFs trazem CPF, não hospedar.
- **`emendas` (3):** transferências especiais da União (Transferegov) de 2022 e 2023: 202212180001 e 202312180001 (Gonzaga Patriota) e 202342130003 (Milton Coelho). Valores e datas das ordens bancárias.
- **`transferencias` (4):** repasses do Fundo Nacional da Cultura (Aldir Blanc 2020, Paulo Gustavo, PNAB 2023 e PNAB 2025). No PNAB 2025 o valor realizado é a parcela de 24/02/2026.
- **`convenios` (14):** todos os instrumentos com vigência desde 2007 no Portal da Transparência do Governo Federal (Funasa, FNDE, Ministério das Cidades e Sudene), com valor celebrado, contrapartida e valor liberado. Os anteriores a 2007, excluídos ou anulados, não entraram.
- **`saude_servicos` (20):** unidades públicas ativas no CNES, com endereço, horário, profissionais por cargo (sem nomes), serviços e telefone. Fora: centro da Covid e SAMU, desativados no CNES. Não publicar os e-mails pessoais que constam no CNES.
- **`tabela_remuneratoria` (10):** subsídios (Lei 291/2024), cargos comissionados e funções gratificadas (LC 10/2025) e piso do magistério 2026 (LC 20/2026), lidos nos PDFs. A LC 14/2025 tem texto idêntico ao da LC 10/2025, inclusive a data: confirmar com o Controle Interno antes de usar.
- **`conselho_fundeb`:** rascunho completado e publicado com a composição do SisCACS/FNDE (mandato 2023–2026, termina em 31/12/2026). Os e-mails conselhofundeb@ e vicepresidenciacacs@, que constam no FNDE, foram criados em 17/12 como apelidos da caixa educacao@; conselhofundeb@ está publicado no contato. Faltam conselheiros de estudantes, sociedade civil, Conselho Tutelar e escolas do campo.
- **`receitas` (21):** receita de 2026 por espécie, prevista e arrecadada até outubro, do RREO do 5º bimestre (Siconfi, Anexo 1). Soma conferida com o total do RREO. Quando sair o 6º bimestre, atualizar estes mesmos 21 registros, sem criar novos.
- **`obras_publicas` (18 rascunhos, Claude, 18/12 15h50):** a fonte foi o TCE-PE, Dados Abertos `Remessa_InstrumentoJuridico` (unidade 764, natureza "Obras"), participantes e `Remessa_Obra`; objeto copiado dos contratos e licitações já publicados. São 15 contratos de 2021–2023 encerrados por fim de vigência (situação física não informada) e 3 de 2025: UBS Antônio Tadeu (020/2025) e creche de Santa Luzia (030/2025) em andamento, e 039/2025 concluída em 18/12/2025 (R$ 421.928,44 medidos e pagos), sem objeto nem contratada na fonte. **Faltam para publicar:** localização e percentual de execução de todas (campos obrigatórios), contratada das três de 2025 e objeto da 039/2025. Dependem do setor de Obras; não inventar. O ObrasGov continuou fora do ar em 18/12.
- **`plano_contratacoes`:** o PNCP informa que não há PCA cadastrado para 2025 nem 2026. Depende do setor de Licitações.

### Rascunhos de dispensas (conferidos em 18/12/2026, 10h40)

Conferidos contra as 197 dispensas publicadas, a validação da gestão e as fontes do TCE-PE e do PNCP. **Feito em 18/12, 10h45:** os 8 prontos e a Inexigibilidade 4/2019 (sem o CPF) foram publicados; as 4 cópias e a Dispensa 17/2025 repetida foram arquivadas. Os grupos abaixo de "Mesmo show" continuam em rascunho.

- **Prontos para publicar (8):** Dispensa 12/2025 (Pepaulo, R$ 48.820,00), Dispensa 17/2025 (E & M, R$ 120.600,27, o registro com fundamento legal), Dispensa 8/2024 (E & M, R$ 72.000,02), Dispensa 4/2024 (laboratório, R$ 58.801,27), Dispensas 10/2020 e 25/2020 (Flavio das Neves, R$ 166.800,00 cada: processos 34/2020 e 55/2020, dois contratos emergenciais com o mesmo objeto) e Inexigibilidades 7/2019 e 6/2019 (Elayne Tyne, R$ 25.000,00 cada: São João em Umbuzeiro Doce e Dia das Mães, eventos diferentes).
- **CPF no nome do fornecedor (1):** Inexigibilidade 4/2019. O contratado aparece como "VALKYRIA BEZERRA SANTOS" seguido do CPF. Retirar o número antes de publicar.
- **Cópia de dispensa já publicada (4):** Dispensas por valor 28, 29, 35 e 39/2025 (mesmo número, processo, fornecedor e valor). Arquivar, não publicar.
- **Repetido entre os rascunhos (1):** a segunda Dispensa 17/2025, sem fundamento legal. Arquivar.
- **Mesmo show em duas unidades do TCE-PE (4):** Inexigibilidade 5/2023 (Pablo, R$ 160.000,00) e 4/2023 (Desejo de Menina, R$ 120.000,00) aparecem duas vezes cada, nas unidades 764 e 1359 do LICON. Na 4/2023 o contratado diverge (Yalê Entretenimento × Yara Tche e Alessandro Eventos). Licitações deve dizer qual registro vale.
- **Número já usado por outra dispensa (1):** Dispensa 27/2025 (caminhões-pipa, M & F, R$ 113.538,80, processo 16/2025). Já há uma Dispensa 27/2025 publicada (Charles Cristiane, R$ 49.790,00, processo 51/2025). Confirmar com Licitações.
- **Sem contratado, valor ou fundamento (11):** Inexigibilidades 1 e 2/2025, 1, 3, 6, 7, 8 e 9/2024, 1/2021 e 6/2020 (valor zero e sem contratado; a 6/2020 também sem fonte) e Inexigibilidade 1/2022 (Bradesco, R$ 99.999,96, sem fundamento legal). Dependem de Licitações.

### Leis do Controle Interno (situação em 17/12/2026, 14h05)

As 31 leis do Drive já foram comparadas, por número e ano, com o módulo `leis` e com o catálogo `app_laws`. **Não cadastrar de novo.**

- **Novas, publicadas com PDF (14):** 020/1998, 34/1999, 91-A/2006, 99/2007, 163/2013, 213/2017, 291/2024, 315/2026 e Complementares 10/2025, 14/2025, 20/2026, 22/2026, 24/2026 e 25/2026.
- **PDF anexado a registro que já existia (7):** 119/2009, 159/2013, 206/2017, 282/2023, 284/2023, 287/2024 e 290/2024.
- **Já no catálogo `app_laws`, com documento (5):** 49/2001, 280/2023, 296/2025, 299/2025 e 300/2025.
- **Arquivo danificado na origem (4):** Complementar 12/2025 (sem registro), 008/1997 (publicada, só com a fonte), 120/2009 e 289/2024 (rascunhos).
- **Possível duplicidade:** 288/2024 (rascunho) parece ser o mesmo documento da 287/2024. Não publicar sem confirmação do Controle Interno.
- **A confirmar:** Complementares 10/2025 e 14/2025 têm o mesmo texto e datas divergentes; estão publicadas sem data.

Não usar "Publicar rascunhos completos" no módulo `leis`. Assinaturas digitais podem mostrar CPF: conferir todo PDF antes de publicar e usar cópia com o número coberto.

### Responsável pelo e-SIC e pela Ouvidoria (17/12/2026, 22h30)

Maria Gesikelle de Souza não responde mais. Nos registros `sic_atendimento` e `ouvidoria_atendimento`, o campo Responsável está como "Em designação pela Prefeitura". **Não colocar nenhum nome** até Jonathas mandar o nome completo da nova responsável. Nome retirado também do site (`www/app.js`), por ordem dele.
