# Atendimento próprio — 31/12/2026

Jonathas autorizou a ativação dos canais municipais. `/esic/` e `/ouvidoria/` passam a ser os destinos próprios; o acervo histórico permanece separado. Os cartões na gestão apontam para os caminhos corretos.

A função `manari_can_attend` permite a administradores já ativos e a gestores ativos com o módulo correspondente (`esic` ou `ouvidoria`) e permissão de gestão documental atender protocolos daquele canal, sem conceder papel de administrador geral. Configuração do e-SIC e SMTP permanecem exclusivas do administrador. Não foram concedidas permissões a pessoa específica. O operador utiliza sua própria conta autenticada.

O teste transacional no banco real confirmou o fluxo e o isolamento entre canais, outro gestor e cidadão, leitura de resposta, histórico, consulta anônima e rejeição da chave incorreta. Todos os dados de teste foram revertidos e os 3 registros existentes de e-SIC e 2 da Ouvidoria preservados. Testado novamente após aplicar as políticas. A validação de recuperação de senha e envio de e-mail real ainda deve ser realizada em conta autorizada.

A designação de responsável e autoridades recursais do e-SIC ainda deve ser feita no painel administrativo após a prefeitura confirmar os responsáveis e a regulamentação. Os parâmetros existentes foram preservados. A chave SMTP exclusiva dos avisos de andamento ainda não está configurada; o protocolo e a resposta podem ser consultados no sistema, mas não se deve afirmar que o envio automático está ativo. A Ouvidoria não promete anonimato técnico absoluto. Não foi migrado o histórico do sistema W3D.
