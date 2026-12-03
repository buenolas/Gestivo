# SCRUM-8: assistente financeiro do gestor no WhatsApp

## Escopo

O MVP permite consultar informações financeiras autorizadas do Gestivo e preparar lançamentos de receita ou despesa pelo WhatsApp. Atendimento ao cliente via CRM não faz parte desta entrega. Não presumimos que todos os planos terão acesso ao canal.

O primeiro recorte cobre somente o rascunho determinístico. Ele valida campos estruturados, aponta o que está faltando e produz um resumo em português para revisão. Não há conexão ao WhatsApp, login por telefone, chamada de IA, persistência ou lançamento contábil neste recorte.

## Próximas entregas

1. **Vincular gestor e empresa.** Iniciar no painel autenticado do Gestivo e comprovar a posse do número. Persistir o vínculo verificado, permitir revogação e revalidar usuário, empresa, permissões, assinatura e plano em cada operação. Um número ou identificador vindo da mensagem não é, por si só, autorização.
2. **Consultas autorizadas.** Reaproveitar as regras do assistente financeiro existente e suas ferramentas de leitura. Validar com dados fictícios de duas empresas, perfis diferentes e assinaturas incompatíveis. O modelo recebe somente os dados necessários à operação; não recebe acesso direto ao banco nem pode escolher o contexto de autorização.
3. **Confirmação e gravação.** Persistir a proposta, com prazo e estado, vinculada à empresa, ao usuário e ao canal. Na preparação e na confirmação, resolver a categoria no contexto autorizado e conferir se ela pertence à empresa, está ativa e corresponde ao tipo do lançamento. A confirmação explícita deve corresponder à proposta mostrada. Alterações invalidam a confirmação anterior. Gravar o lançamento e o estado final da proposta na mesma transação, com uma regra de unicidade no banco para que eventos repetidos não dupliquem a operação. O serviço financeiro atual confirma sua própria transação: ajustar essa fronteira antes de reutilizá-lo no canal.
4. **Canal de homologação.** Definir provedor e número de teste, autenticar eventos recebidos e normalizar IDs. Testar consulta, rascunho, confirmação, cancelamento, repetição de eventos e indisponibilidade do provedor sem usar dados de clientes. Logs e métricas devem evitar conteúdo e identificadores desnecessários. Não adicionar CRM, QR Code ou provedor alternativo sem decisão explícita.

## Critérios antes de liberar um piloto

- Proposta incompleta pede os campos pendentes e não permite gravação.
- Dados e vínculos de teste continuam isolados por empresa e usuário. Desvincular número, perder permissão ou ficar sem acesso ao plano impede novas operações.
- Ao confirmar uma proposta válida, o lançamento corresponde ao resumo; cancelamento, vencimento ou repetição não geram lançamentos novos.
- Plano, limites de uso, provedor, número de teste, credenciais e configuração do canal ficam documentados antes da validação externa. Use o gerenciador de segredos da homologação, sem colar valores no Jira, no GitHub ou em conversas.
- Opções de canal (API oficial vs. conexão baseada em sessão), custo e operação serão analisadas antes de pedir a configuração ao responsável. Nenhum merge ou deploy faz parte deste plano de desenvolvimento.
