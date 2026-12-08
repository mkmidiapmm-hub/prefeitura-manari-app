# Comunicação entre Educação e Diário Eletrônico

O portal recebe solicitações dos responsáveis e as envia ao Diário pela integração existente. A escola analisa no Diário; cada decisão retorna ao protocolo do portal, com orientação e autoria automática identificada. Receber uma solicitação continua sem garantir vaga.

| Diário | Portal |
|---|---|
| em_analise | em_analise |
| pendencia | documentos_pendentes |
| matriculada, com vínculo confirmado | confirmado |
| cancelada | cancelado |

O retorno utiliza a função education-diary-status no Supabase do portal e uma fila privada no Supabase do Diário. O despachante roda a cada minuto. A confirmação é recolhida no ciclo seguinte; falhas transitórias usam reenvio com intervalo crescente. Não há envio de e-mail ou WhatsApp nessa comunicação.

## Arquivos e destinos

| Arquivo | Destino |
|---|---|
| portal.sql | Manari conectado, dxvqiiawthxwkypvsxci |
| portal-outbound-guard.sql | Mesmo banco do portal |
| diary.sql | diario-manari, fuinhvqwmwmjxxjvmhfs |
| diary-source-cancellation.sql | Mesmo banco do Diário |
| ../../supabase/functions/education-diary-status | Edge Function no projeto do portal |

Os arquivos SQL são a definição consolidada para instalação nova, depois da integração original. Não reaplicar scripts de criação sobre uma instalação já configurada. O histórico real de migrações fica nos respectivos projetos Supabase.

A credencial exclusiva do retorno é provisionada fora do repositório: segredo portal_status_integration_key no Vault do Diário, apenas seu SHA-256 e a habilitação em diary_sync.status_config no portal. A Edge Function usa autenticação própria; a RPC de recebimento é restrita a service_role. Contas, senhas e chaves de serviço não são enviadas ao navegador.

## Consistência

- Eventos repetidos são reconhecidos sem duplicar histórico. Revisões antigas são ignoradas.
- Escola, protocolo e solicitação devem corresponder. A confirmação exige o indicador de vínculo acadêmico já existente no Diário.
- O cancelamento no portal encerra somente uma solicitação ainda não matriculada no Diário. Uma matrícula acadêmica confirmada exige tratamento pela equipe.
- Uma decisão recebida não volta à fila de envio do portal. A situação de origem mostrada no Diário é atualizada após a confirmação do portal.
- Conflitos com um protocolo já encerrado ficam registrados em diary_sync.status_receipts, com outcome=conflict, para conferência administrativa.
- Cancelar um pedido pelo retorno libera o horário reservado. Atualizações automáticas usam origin=diario; lançamentos humanos continuam exigindo autoria.
- A integração não abre matrículas, cria turmas, concede acesso, transfere notas ou publica documentos.

## Conferência e recuperação

Consultar portal_status_sync.outbox e portal_status_sync.enqueue_errors no Diário; diary_sync.status_receipts e a fila original no portal. Esses objetos são privados. O despachante para após 12 tentativas, ou imediatamente diante de erro permanente de autenticação/configuração/validação.

Depois de corrigir a causa, o operador pode reabilitar apenas os registros não entregues com next_attempt=infinity, zerando attempts e net_id e definindo next_attempt=now(). Não apagar uma decisão escolar para tentar reenviá-la.

## Verificação

Testes HTTP em tests/education-diary-status.test.mjs, fluxo do painel em tests/education-management-dom.test.mjs, verificações transacionais com ROLLBACK em tests/education-diary-status-rls.sql (portal) e tests/education-diary-return-transaction.sql (Diário).

O ensaio de transporte usa solicitações explicitamente técnicas, confirma o recebimento em ambos os bancos e verifica o reenvio idempotente. Os registros de teste devem ser removidos e as contagens acadêmicas conferidas. Um piloto com responsáveis e equipe autenticados continua necessário antes de abrir atendimento real à rede.
