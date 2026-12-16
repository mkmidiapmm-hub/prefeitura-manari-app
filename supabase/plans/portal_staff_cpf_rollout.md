# Login administrativo por CPF — proposta de integração (não publicada)

Escopo: Central de Gestão do Portal de Manari. Preservar todos os usuários, convites, módulos, senhas e políticas existentes. Não alterar a autenticação pública.

## Fluxo
- Master cadastra nome, CPF validado, e-mail opcional, setor e perfil (gestor ou supervisor). A conferência da identidade é presencial.
- CPF é identificador, nunca senha. Usar conta Auth com UUID existente; para funcionário sem e-mail, estudar identificador técnico aleatório, não derivado do CPF, no servidor, sem usar endereços de terceiros. Não vincular automaticamente contas preexistentes.
- Provisionamento administrativo somente por API oficial do Auth, com autorização master verificada no servidor a cada chamada. Não modificar diretamente auth.users.
- Senha inicial individual, entregue presencialmente, não registrada em logs, com expiração e troca obrigatória. O vínculo setorial fica inativo até troca real da credencial, verificada pelo servidor; a UI não é a barreira de segurança.
- Login CPF deve resolver associação via serviço seguro e usar a autenticação oficial. Não retornar identificador técnico ao cliente, não revelar se CPF existe. Aplicar limitação de tentativas por origem e identificador, respostas genéricas, proteção contra abuso e TLS.
- A associação de CPF guarda HMAC-SHA256 com segredo dedicado fora do cliente; nunca hash simples de CPF. Planejar rotação de segredo, exclusão, auditoria sem CPF completo. O script SQL adjacente é rascunho da tabela, não executado.
- Redefinição administrativa após identificação presencial, revogação de sessões anteriores, nova credencial provisória individual, novo bloqueio até troca. Não usar senha comum.
- Corrigir separadamente URL oficial de retorno do e-mail. Manter login e confirmação atuais dos cidadãos.

## Integração ainda necessária
1. Revisar todas as políticas/RPCs que concedem acesso administrativo e de armazenamento (não apenas current_portal_staff_profile).
2. Implementar serviço de provisionamento, login e troca obrigatória, com idempotência, rollback e auditoria atribuída ao master; chaves privilegiadas exclusivamente no servidor.
3. Integrar ao www/portal-auth.js (renderLogin, refreshIdentity, renderAdminOverview) e proteger abertura direta em www/portal-cms.js e demais áreas; preservar fluxo acceptInviteIfPresent.
4. Testar em ambiente isolado antes de executar migração ou publicar. Não assumir que um usuário inativo está impedido de usar todas as APIs.
5. Validar permissões negativas, concorrência, CPF repetido, tentativas excessivas, senhas provisórias, sessões revogadas, login por e-mail, convites e acesso ao scanner. Testar master, gestor, supervisor e cidadão.
6. Publicar apenas após testes de ponta a ponta e revisão; manter rollback.

## Estado
Utilitário de validação de CPF e classificação do login criado nesta branch; 12 verificações locais do algoritmo foram aprovadas. Nenhuma conta real criada/alterada, nenhum CPF registrado, nenhuma migração executada e nenhuma mudança em produção. Não constitui uma autenticação funcional.
