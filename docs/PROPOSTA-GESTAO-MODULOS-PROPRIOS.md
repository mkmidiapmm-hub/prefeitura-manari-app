# Proposta — Central de Gestão: apenas módulos próprios

**Rascunho. Não publicar sem autorização.** Proposta complementar à nº 16, criada sobre a branch `proposta/pntp-fontes-unificadas`, para preservar a revisão de fontes e permitir revisão separada. A branch principal, banco, tabelas, registros, permissões e publicações existentes permanecem inalterados.

## Escopo e reversão

Consulta somente de leitura a `public.portal_module_schemas` em 09/12/2026: 81 módulos ativos, dos quais 25 permanecem visíveis em dez setores e 56 são ocultados na Central independente. Emendas parlamentares e Pix compartilham o módulo `emendas` (duas consultas públicas; um cadastro). O filtro é uma lista explícita em `scripts/gestao-modulos-proprios.json` aplicada somente ao build da Central. Não altera `active` no banco, RLS, usuários, concessões, ou o CMS do portal oficial. Reativar futuramente adicionando o código ao arquivo de configuração e aprovando novo build. A lista restringe a interface e não é uma nova barreira de autorização do banco.

O painel PNTP mantém os 96 critérios para o administrador, e os demais perfis mantêm o escopo de conferência que já possuíam. Controle Interno e setores sem módulo próprio mantêm acesso ao painel de conferência conforme as permissões originais. Não transferir tarefas ao fornecedor externo sem confirmação de que a consulta existe e funciona. A ocultação dos módulos não expressamente solicitados não comprova cobertura pela W3D.

## Inventário por setor

| Setor | Permanecem | Ocultos | Quantidades (visíveis / ocultos) |
|---|---|---|---:|
| Administração | Concursos e Seleções (demais atos); Carta de Serviços | Estrutura e responsáveis; Perguntas frequentes; Planejamento estratégico; Diário Oficial; Editais; LGPD | 2 / 6 |
| Agricultura | — | Agricultura | 0 / 1 |
| Assistência Social | Conselho de Assistência Social | Assistência Social | 1 / 1 |
| Controle Interno | Painel PNTP (ferramenta, não módulo de alimentação) | Relatórios de gestão; Apreciação e julgamento das contas; Prestação de Contas; Controle Interno; Auditorias; Dados Abertos | 0 / 6 |
| Convênios | Emendas Parlamentares (inclui Pix) | Convênios | 1 / 1 |
| Educação | Vagas e espera em creches; Conselho do Fundeb; Transporte escolar | Plano e resultados da Educação; Educação | 3 / 2 |
| Esportes | — | Esporte | 0 / 1 |
| Finanças | Dívida ativa; Ordem cronológica de pagamentos; Renúncias de receitas; Projetos culturais e esportivos incentivados | Receitas; Despesas; Empenhos; Pagamentos; Transferências; PPA; LDO; LOA; RREO; RGF | 4 / 10 |
| Jurídico | Governo digital | Regulamentação da LAI; Leis Municipais; Decretos; Portarias | 1 / 4 |
| Licitações | Fornecedores sancionados | Licitações; Contratos; Dispensas e Inexigibilidades; Fornecedores; Atas de adesão e registro de preços; Plano anual de contratações; Fiscais de contratos | 1 / 7 |
| Obras | Medições e preços; Obras paralisadas; Obras Públicas | — | 3 / 0 |
| Ouvidoria | Estatísticas anuais do e-SIC; Informações classificadas; Informações desclassificadas; Pesquisas de satisfação; Relatórios anuais da Ouvidoria | Atendimento do SIC; Atendimento da Ouvidoria; LAI/e-SIC; Ouvidoria (módulos genéricos de publicação, não os canais de atendimento) | 5 / 4 |
| Patrimônio | — | Patrimônio; Frota | 0 / 2 |
| RH | — | Servidores e Remunerações; Folha de Pagamento; Diárias; Tabela remuneratória; Estagiários; Terceirizados; Tabela de diárias | 0 / 7 |
| Saúde | Unidades e serviços; Filas de regulação; Estoques de medicamentos; Conselho de Saúde | Planos e relatórios da Saúde; Medicamentos e como obter; Saúde | 4 / 3 |
| Transportes | — | Transportes | 0 / 1 |
| **Total** | | | **25 / 56** |

## Conferência da proposta nº 16

No código do mapa da proposta nº 16: 3.1–3.2 apontam diretamente a Município Online/receita; 4.1–4.2 a Município Online/despesa#resumoOrc; 4.3 a Município Online/despesa. 5.1–5.3 (transferências e acordos), 6.1–6.6 (pessoal e editais), 7.1–7.2 (diárias), 8.1–8.3, 8.5–8.6 (licitações, atas e plano), 9.1 e 9.3 (contratos e fiscais), 11.1–11.6 e 11.8–11.10 (contas e orçamento) apontam a páginas específicas W3D. Não são links à página inicial. O critério 9.4 permanece na consulta própria de ordem cronológica, distinta dos pagamentos em geral.

Exceções: 2.6 (leis, portarias, decretos), 8.4 (dispensa e inexigibilidade), 9.2 (contratos e aditivos) e 18.1 (planos e relatórios da Saúde) apontam primeiro a uma página local de referências com links específicos (sem iframe, cópia ou importação); 2.6 ainda inclui os decretos próprios. Não existe comprovação de uma URL externa única que reúna integralmente cada conjunto. A decisão de alterar essas referências deve ser revisada antes de publicar a nº 16.

A nova definição de fontes próprias também exige revisar 19.2 (creches, atualmente W3D), 19.3 (Fundeb, duas referências), 18.2 (unidades/serviços e escalas), 16.4 (projetos incentivados), 18.6 (Conselho de Saúde) e 19.4 (Conselho de Assistência Social). Os três últimos ainda apontam para solicitação pelo e-SIC com aviso de pendência, não para dados específicos. Transporte escolar e relatório anual da Ouvidoria têm consultas próprias no portal, mas não são critérios isolados na matriz de 96 itens. Devem manter seus acessos. A proposta nº 16 não foi modificada nesta etapa.

Os módulos `projetos_incentivados`, `creches`, `conselho_saude` e `conselho_assistencia` já existem no banco; na Central anterior, o botão de consulta pública desses módulos cai no fallback genérico. É necessário validar/definir seus destinos públicos específicos em revisão separada. `dados_abertos` e as informações institucionais, de LGPD e de atendimento são exemplos de obrigações que não podem ser consideradas atendidas simplesmente porque o módulo de alimentação foi ocultado.

Não foi realizada nova auditoria do conteúdo, disponibilidade ou atualização das fontes externas. Não se alterou a W3D ou o Município Online.
