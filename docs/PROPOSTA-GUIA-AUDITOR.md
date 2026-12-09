# Proposta — Guia do Auditor PNTP (não publicado)

Base: propostas nº 16 (fontes unificadas) e nº 17 (módulos próprios). Revisão separada. Não integrar nem publicar sem autorização expressa. Nenhuma alteração foi aplicada ao Supabase, Cloudflare, W3D ou Município Online. Os dados oficiais permanecem preservados.

## Os 13 critérios

| Critérios | Setor | Módulo já existente | Consulta pública proposta |
|---|---|---|---|
| 2.1, 2.2, 2.3, 2.4, 2.5, 2.8 | Administração | estrutura | /transparencia/consultas/estrutura/ |
| 12.1, 12.2, 12.6 | Ouvidoria/e-SIC | sic_atendimento | /transparencia/consultas/atendimento-sic/ |
| 14.1 | Ouvidoria | ouvidoria_atendimento | /transparencia/consultas/atendimento-ouvidoria/ |
| 16.4 | Finanças | projetos_incentivados | /transparencia/consultas/projetos-incentivados/ |
| 18.6 | Saúde | conselho_saude | /transparencia/consultas/conselho-saude/ |
| 19.4 | Assistência Social | conselho_assistencia | /transparencia/consultas/conselho-assistencia/ |

A nº 17 já mantinha os três últimos módulos, mas faltava vincular as consultas. Reativam-se apenas três módulos existentes no build independente, resultando em 28 módulos visíveis e 53 ocultos (81 existentes). Acrescenta-se um campo opcional de URL de rede social em estrutura, por SQL proposto. A capa destaca a consulta institucional. A presença de um registro de estrutura não prova que haja rede social oficial; a equipe deve alimentar a URL e conferir os perfis. Autoridades do e-SIC dependem de designação válida. Nenhuma conta ou permissão nova criada. Acrescentada consulta própria de creches; Fundeb, emendas e saúde passam a apontar para as respectivas consultas próprias. Os dados das filas não devem identificar crianças ou pacientes.

## Guia

96 critérios e classificações preservados; uma ação principal por critério; setor por extenso; filtro de pesquisa e classificação; data de atualização dos dados, anos disponíveis, instruções de filtro/exportação e situação. O registro `www/portal-auditor-registry.js` centraliza os destinos, incluindo 39 critérios com consulta própria (inclusive Dados Abertos, que permanece oculto na nº 17), 36 W3D, 5 Município Online, 8 referências compostas e 8 institucionais. As referências compostas são páginas específicas por critério, sem copiar ou embutir páginas externas. Não se confirma URL única externa capaz de demonstrar todo o conjunto exigido. Os destinos anteriores ficam preservados.

Nas consultas próprias, indicadores do banco consultam apenas `status=published`, paginam os registros e calculam última alteração/publicação e anos identificados em campos de exercício/referência. Não inferem exercício pela data de upload. Registros sem ano explícito não geram ano fictício. O indicador descreve registros na Central, não prova completude, nem atualidade do fato administrativo. As consultas públicas preservam eventual acervo histórico local. O monitor consulta também o acervo local antes de concluir que não há registros na consulta própria. Na W3D/Município Online e fontes institucionais, responsáveis autorizados informam data, anos, instruções e situação no painel PNTP; se não informados, exibe-se “não confirmado”. Não atribuir datas de conferência como datas reais de atualização. A matriz permanece referência; não é aprovação do TCE.

## Banco e segurança — pendente de implantação

Arquivo `database/proposta-guia-auditor.sql`: tabelas separadas para metadados públicos e resultados do monitor. RLS e escopo de escrita baseados nas políticas existentes de revisão do critério, somente perfis autorizados. Metadados públicos não incluem notas internas nem identidade de usuário. Não alterar registros, RLS preexistente ou tabelas de atendimento. Aplicação do SQL exige validação em ambiente de testes, teste de RLS com perfis reais e autorização.

## Monitor periódico — pendente de implantação

`scripts/check-pntp-links.cjs` verifica os 96 destinos e fontes complementares, deduplica URLs e limita concorrência. 404/410 = quebrado; 5xx, timeouts, redirects suspeitos = não confirmado. HTTP 200 confirma acesso, não conteúdo. Para módulos próprios, consulta registros publicados e, quando zero, verifica JSON histórico. Para fontes externas dinâmicas, situação depende de conferência do responsável; não é possível afirmar automaticamente que uma grade renderizada por JavaScript esteja vazia com HTTP simples. O painel identifica link quebrado, falha de acesso, sem registros identificados e ausência de execução. A situação externa manual é atribuída ao setor.

Workflow `.github/workflows/pntp-monitor.yml` proposto diariamente às 07h (10h UTC), somente main, com variável `PNTP_MONITOR_ENABLED=true`. Não ativado. O job usa credencial de servidor em segredo de ambiente protegido, jamais exposta ao navegador; a proposta usa chave service_role para gravar somente a tabela de checks via script. Antes de ativar, preferir credencial de escrita com escopo restrito e aprovação da política de segurança do município. Não armazenar credencial em GitHub público ou código. Sem credencial, o monitor não grava. O código de teste não chama a produção nem publica.

## Antes de publicar

- Revisar 8 critérios compostos (página única de referências), 15.4 Dados Abertos e rotas institucionais sem confirmação.
- Validar conteúdo de cada fonte externa, datas, anos e instruções de filtros/exportação. Não presumir que há dados.
- Validar SQL/RLS e campos de rede social; confirmar gestores e permissões de publicação.
- Validar visualmente desktop e celular, login real e preenchimento de metadados; executar monitor em ambiente de teste, sem gravação real.
- Aprovar em sequência 16, 17 e esta proposta, atualizar a base de revisão e revisar conflitos; configurar agendamento e segredo somente depois de autorização. Não houve publicação.
