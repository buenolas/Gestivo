# Gestivo

Uma plataforma de gestao empresarial para pequenas e medias empresas, combinando controle financeiro com a evolucao de funcionalidades de CRM e relacionamento comercial.

Este documento apresenta o produto, os fluxos disponiveis, a direcao atual e as orientacoes operacionais. O Gestivo superou o enquadramento de MVP e esta em evolucao continua.

---

## 1. Apresentacao do produto

O Gestivo ajuda empresas a organizar entradas, saidas, contas a pagar, contas a receber e fluxo de caixa, e esta evoluindo para oferecer mais recursos de CRM e relacionamento com clientes e outras contrapartes.

A gestao financeira e uma base central da plataforma. A frente de CRM tambem faz parte da direcao atual do produto. A area de Contrapartes e a base existente para essa evolucao; os fluxos especificos serao desenvolvidos conforme as prioridades do usuario.

O produto nao pretende se tornar um ERP completo. Seu objetivo e reunir ferramentas claras para a rotina financeira e para a gestao das relacoes comerciais, preservando seguranca e simplicidade para pequenas e medias empresas.

A plataforma deve ajudar a responder perguntas como:

- Quanto entrou e saiu neste mes?
- Quais contas estao vencendo e quais recebimentos estao pendentes?
- Como esta o saldo da empresa?
- Quais categorias concentram despesas?
- Quais pessoas e empresas estao relacionadas ao negocio e como organizar esse relacionamento?
- Como aproveitar dados ja registrados sem recomecar tudo do zero?

## 2. Publico-alvo

O produto atende pequenas empresas, prestadores de servico e negocios locais que precisam organizar o financeiro e melhorar a gestao de suas relacoes comerciais.

Exemplos incluem pequenas lojas, clinicas, escritorios, prestadores de servico, restaurantes, negocios familiares e empresas que hoje dependem de planilhas ou controles manuais.

## 3. Proposta de valor

### Gestao financeira clara

A empresa acompanha lancamentos, saldo, vencimentos e categorias em uma plataforma centralizada, com isolamento de dados por empresa.

### Evolucao do relacionamento comercial

A plataforma possui uma base de Contrapartes e esta ampliando sua direcao para incluir funcionalidades de CRM. A documentacao e as entregas devem distinguir claramente o que ja esta implementado daquilo que ainda sera desenvolvido.

### Migracao a partir de planilhas

O sistema permite importar arquivos CSV ou XLSX de ate 5 MB, ajudando o cliente a aproveitar dados que ja possui. O fluxo de importacao foi pensado para reduzir atrito: enviar arquivo, revisar, mapear campos, validar e confirmar a criacao dos lancamentos.

### Controle por assinatura

Cada empresa inicia com trial gratuito de 30 dias. Depois do trial, o administrador escolhe um plano mensal e paga pelo Stripe Checkout. O login continua funcionando enquanto a assinatura aguarda pagamento, mas as rotas financeiras so sao liberadas apos confirmacao por webhook assinado do Stripe. O administrador tambem pode acessar faturas e atualizar o meio de pagamento pelo portal hospedado do Stripe.

### Dados isolados por empresa

Os dados financeiros pertencem sempre a uma empresa. O usuario comum nao informa company_id; o backend identifica a empresa a partir da sessao autenticada. Isso reduz risco operacional e preserva o isolamento entre clientes.

### Precisao para dinheiro

Valores monetarios sao tratados com Decimal no backend e com campos NUMERIC ou DECIMAL no banco de dados. O produto evita calculos financeiros com float.

## 4. Funcionalidades da plataforma

A plataforma ja oferece uma base de gestao financeira e operacional:

- cadastro self-service de empresa e usuario administrador;
- trial gratuito de 30 dias;
- login com e-mail e senha, confirmacao de e-mail e recuperacao de senha;
- onboarding com dados iniciais da empresa;
- controle de acesso por assinatura;
- escolha de plano mensal e renovacao pelo Stripe Billing;
- consulta de faturas e atualizacao de pagamento pelo portal do Stripe;
- renovacao manual excepcional por platform_admin;
- categorias financeiras com subcategorias;
- lancamentos financeiros de entrada e saida;
- contas a pagar e a receber como visoes filtradas de lancamentos;
- dashboard e fluxo de caixa;
- importacao CSV/XLSX de ate 5 MB;
- exportacao CSV de lancamentos financeiros;
- Contrapartes como base para evolucao do CRM;
- area administrativa para acompanhamento de clientes, planos e renovacoes.

O CRM e uma frente ativa de evolucao do produto. Esta descricao nao promete funcionalidades que ainda nao foram implementadas.

## 5. Diretrizes e limites atuais

CRM e relacionamento comercial fazem parte da direcao aprovada do Gestivo. Funcionalidades especificas serao definidas e implementadas progressivamente conforme os pedidos e prioridades do usuario.

O Gestivo nao pretende se tornar um ERP completo. Emissao de nota fiscal, integracao bancaria, conciliacao bancaria, folha de pagamento, estoque avancado, integracao contabil, outros gateways de pagamento, automacoes de comunicacao, aplicativo mobile nativo, permissoes complexas, relatorios avancados, exportacao PDF e exportacao Excel formatada nao fazem parte da direcao atual e exigem autorizacao especifica.

O Stripe Billing, Checkout, webhooks de assinatura e fatura e Customer Portal ja fazem parte da integracao autorizada para cobranca recorrente da plataforma. Essa decisao nao autoriza outros gateways ou pagamentos automatizados.

---

## 6. Experiencia do cliente

### Primeiro acesso

O cliente entra no sistema, cria sua conta, confirma o e-mail e conclui a configuracao inicial da empresa. A partir dai, recebe 30 dias de trial gratuito para usar as funcionalidades financeiras.

### Recuperacao de senha

Na tela de login, o usuario pode solicitar um codigo de verificacao por e-mail para redefinir a senha. O envio usa o mesmo `EMAIL_DELIVERY_MODE` configurado para confirmacao de e-mail (`mock`, SMTP ou Brevo) e nao revela se o e-mail informado existe.

### Rotina diaria

No uso cotidiano, a empresa registra entradas e saidas, acompanha contas a pagar e a receber, revisa o dashboard do mes e mantem categorias financeiras organizadas.

### Migracao de planilhas

Empresas que ja possuem uma planilha podem importar os dados para reduzir trabalho manual. A importacao cria lancamentos financeiros e respeita as categorias ja cadastradas.

### Renovacao

Ao fim do trial ou da assinatura, o usuario continua conseguindo entrar no sistema, mas o acesso financeiro fica bloqueado. O administrador da empresa escolhe um dos quatro planos mensais e conclui o pagamento no Stripe Checkout. O acesso só e liberado quando o webhook assinado confirma o estado da assinatura. O portal de cobranca do Stripe permite consultar faturas e atualizar o meio de pagamento. A renovacao manual por `platform_admin` permanece disponivel para operacao excepcional.

---

## 7. Tutorial: criar conta e configurar empresa

Este fluxo e destinado ao primeiro usuario da empresa. Ele sera o administrador da conta.

1. Acesse a tela inicial do sistema.
2. Clique em criar conta.
3. Informe e-mail e senha.
4. Confirme o e-mail pelo link ou token de verificacao.
5. Preencha a configuracao inicial:
   - nome da empresa;
   - nome completo do usuario;
   - saldo inicial da empresa.
6. Salve para acessar o painel financeiro.

Resultado esperado: a empresa e criada, o usuario se torna `company_admin` e o trial gratuito de 30 dias e iniciado.

## 8. Tutorial: entender o dashboard

O dashboard e a primeira visao gerencial do sistema. Ele resume o mes atual e ajuda o usuario a tomar decisoes rapidas.

Use esta tela para acompanhar:

- entradas do mes;
- saidas do mes;
- saldo atual;
- contas vencendo;
- recebimentos pendentes;
- distribuicao por categorias;
- comportamento geral do caixa.

Boas praticas:

- revise o dashboard no inicio e no fim do dia;
- mantenha lancamentos liquidados atualizados;
- use categorias consistentes para facilitar leitura;
- acompanhe pendencias antes de tomar decisoes de pagamento.

## 9. Tutorial: cadastrar categorias financeiras

Categorias ajudam a agrupar lancamentos para entender para onde o dinheiro esta indo e quais entradas sustentam o caixa. O tipo de movimentacao (entrada ou saida) e definido no lancamento, nao na categoria. Uma categoria pode ter subcategorias de um nivel para detalhar o controle.

Exemplos de categorias:

- vendas;
- mensalidades;
- servicos prestados;
- aluguel;
- fornecedores;
- impostos;
- marketing;
- energia;
- internet;
- manutencao.

Passo a passo:

1. Acesse o menu Categorias.
2. Crie uma nova categoria.
3. Informe um nome claro.
4. Opcionalmente, escolha uma categoria principal para criar uma subcategoria.
5. Salve. Os lancamentos continuam definindo se o movimento e entrada ou saida.

Recomendacao: comece com poucas categorias. Uma categorizacao simples e consistente costuma ser mais util do que uma lista enorme dificil de manter.

## 10. Tutorial: cadastrar lancamentos

Lancamentos sao o centro do sistema. Cada entrada ou saida relevante deve ser registrada como um lancamento financeiro.

Campos importantes:

- tipo: entrada ou saida;
- descricao;
- valor;
- categoria;
- data de competencia;
- data de vencimento;
- data de liquidacao, quando pago ou recebido;
- status;
- contraparte ou observacao relacionada, quando aplicavel.

Passo a passo:

1. Acesse Lancamentos.
2. Clique para criar um novo lancamento.
3. Escolha se e entrada ou saida.
4. Informe descricao, valor e categoria.
5. Preencha as datas financeiras.
6. Defina o status correto.
7. Salve.

Como usar os status:

- pendente: valor previsto, ainda nao pago ou recebido;
- liquidado: valor ja pago ou recebido;
- cancelado: valor desconsiderado da rotina financeira.

Boas praticas:

- use `competence_date` para analise gerencial;
- use `due_date` para previsao de pagamentos e recebimentos;
- use `settled_at` apenas quando o dinheiro realmente entrou ou saiu;
- evite apagar historico financeiro; prefira cancelamento quando fizer sentido.

## 11. Tutorial: acompanhar contas a pagar

Contas a pagar sao uma visao filtrada dos lancamentos de saida. Elas ajudam a empresa a saber o que precisa pagar, o que esta vencendo e o que ja foi liquidado.

Passo a passo:

1. Acesse A pagar.
2. Revise lancamentos pendentes.
3. Verifique datas de vencimento.
4. Abra o lancamento quando precisar corrigir informacoes.
5. Marque como liquidado quando o pagamento for concluido.

Rotina recomendada:

- olhar vencimentos da semana;
- priorizar contas vencidas ou proximas do vencimento;
- conferir se pagamentos liquidados aparecem corretamente no saldo;
- manter despesas recorrentes simples registradas manualmente.

## 12. Tutorial: acompanhar contas a receber

Contas a receber sao uma visao filtrada dos lancamentos de entrada. Elas mostram valores que a empresa espera receber e ajudam a acompanhar atrasos.

Passo a passo:

1. Acesse A receber.
2. Revise recebimentos pendentes.
3. Confira vencimentos.
4. Atualize o lancamento quando o pagamento for recebido.
5. Marque como liquidado para refletir o valor no caixa realizado.

Rotina recomendada:

- revisar recebimentos pendentes diariamente;
- separar o que esta previsto do que ja foi recebido;
- manter descricoes claras para facilitar busca;
- registrar o recebimento somente quando o dinheiro estiver confirmado.

## 13. Tutorial: importar planilhas CSV/XLSX

A importacao e o principal caminho para migrar empresas que ja possuem controles em Excel, Google Sheets ou arquivos CSV.

Antes de importar:

- o arquivo deve ter no maximo 5 MB;
- as categorias usadas na planilha devem existir no sistema;
- valores monetarios devem estar em formato claro;
- a planilha deve representar lancamentos financeiros;
- contatos, clientes ou fornecedores devem ser mapeados como nome da contraparte, nao como cadastro separado.

Fluxo recomendado:

1. Acesse Importacao.
2. Envie o arquivo CSV ou XLSX.
3. Revise a pre-visualizacao.
4. Mapeie colunas da planilha para campos do sistema.
5. Corrija erros apontados pela validacao.
6. Confirme a importacao.
7. Revise os lancamentos criados.

Exemplo de colunas uteis em uma planilha:

```text
descricao,tipo,valor,categoria,vencimento,competencia,status,contraparte
Venda balcao,entrada,250.00,Vendas,2026-06-10,2026-06-01,settled,Cliente avulso
Aluguel,saida,1800.00,Aluguel,2026-06-05,2026-06-01,pending,Imobiliaria
```

Observacao: a importacao nao cria categorias automaticamente. Isso evita bagunca no plano de categorias e preserva controle da empresa sobre sua organizacao financeira.

## 14. Tutorial: exportar lancamentos em CSV

A exportacao CSV permite retirar os lancamentos do sistema para analise externa, backup operacional ou conferencia.

Passo a passo:

1. Acesse Lancamentos.
2. Aplique filtros, se necessario.
3. Use a opcao de exportacao CSV.
4. Baixe o arquivo `lancamentos-financeiros.csv`.
5. Abra em uma planilha apenas para conferencia ou analise complementar.

A exportacao deve respeitar os filtros da empresa autenticada e nao deve incluir dados de outras empresas.

## 15. Tutorial: renovar acesso de uma empresa

Este fluxo e exclusivo para `platform_admin`.

Quando uma assinatura vence:

- o cliente continua conseguindo fazer login;
- o acesso financeiro fica bloqueado;
- o status pode ir para `pending_payment`;
- o administrador da empresa pode iniciar o Checkout mensal do Stripe;
- a liberacao acontece apos confirmacao por webhook assinado;
- o `platform_admin` ainda pode registrar uma renovacao manual quando necessario.

Passo a passo do administrador:

1. Acesse a area de administracao da plataforma.
2. Abra a visao de clientes ou assinaturas.
3. Localize a empresa.
4. Registre o pagamento manual.
5. Confirme a renovacao.
6. Verifique a nova data de acesso.

Regra de negocio:

- se a assinatura ainda estiver ativa, a renovacao soma novo periodo ao vencimento atual;
- se a assinatura estiver vencida, o novo periodo conta a partir da data de pagamento ou confirmacao;
- toda renovacao manual deve gerar historico em `manual_payments`.

---

## 16. Perfis de usuario

### Administrador da empresa

O primeiro usuario criado no cadastro self-service se torna administrador da empresa. Ele pode configurar a empresa, cadastrar categorias, gerenciar lancamentos, importar planilhas, acompanhar o dashboard e acessar as visoes financeiras.

### Usuario comum da empresa

Usuario voltado para operacao financeira limitada conforme regras atuais do produto. Ele acessa somente as funcionalidades permitidas para sua rotina, sempre dentro da empresa autenticada.

### Administrador da plataforma

Perfil interno usado para operar planos, clientes, assinaturas e pagamentos manuais. Esse usuario nao e criado por cadastro publico.

Na lista de clientes, o `platform_admin` pode excluir perfis de teste. A ação revoga o acesso imediatamente, mantém o histórico por 30 dias e o job diário remove a empresa, os usuários e os dados vinculados após esse prazo. Essa ação não cancela assinaturas no Stripe.

## 17. Regras importantes de seguranca e negocio

### Isolamento por empresa

Toda operacao financeira deve usar a empresa da sessao autenticada. O usuario comum nunca e fonte confiavel para informar `company_id`.

### Assinatura

Status usados pelo sistema:

- `trialing`: periodo gratuito ativo;
- `active`: assinatura paga ativa;
- `pending_payment`: trial ou assinatura vencida aguardando pagamento;
- `canceled`: cancelamento manual;
- `blocked`: bloqueio administrativo.

O status expired nao e utilizado pelo sistema.

### Dinheiro

Valores monetarios devem usar `Decimal` no backend e `NUMERIC(14,2)` ou `DECIMAL(14,2)` no banco de dados. A API deve preferir dinheiro como string no JSON.

### Historico financeiro

O produto deve evitar exclusao fisica de lancamentos. Quando houver necessidade de remover impacto financeiro, a preferencia e usar cancelamento ou soft delete, mantendo rastreabilidade.

---

## 18. Roteiro de demonstracao para cliente

Use este roteiro em apresentacoes comerciais ou validacoes com usuarios iniciais.

1. Apresente o problema: planilhas dispersas, pouca visibilidade e dificuldade de acompanhar vencimentos.
2. Mostre o cadastro self-service e explique o trial de 30 dias.
3. Conclua o onboarding com nome da empresa e saldo inicial.
4. Cadastre categorias simples e, se ajudar, uma subcategoria para detalhar despesas.
5. Crie uma entrada liquidada.
6. Crie uma saida pendente com vencimento proximo.
7. Abra o dashboard e mostre o impacto nos indicadores.
8. Em Lancamentos, use o filtro rapido A pagar para destacar despesas pendentes.
9. Use o filtro rapido A receber para destacar entradas pendentes.
10. Importe uma planilha pequena de exemplo.
11. Exporte os lancamentos em CSV.
12. Simule o bloqueio por assinatura vencida e explique que o login permanece disponivel.
13. Mostre a renovacao manual pelo `platform_admin`.

Mensagem central da demonstracao: o Gestivo combina organizacao financeira e evolucao da gestao de relacionamento comercial sem exigir a implantacao de um ERP completo.

## 19. Principios de sucesso do produto

A evolucao do Gestivo deve ajudar empresas a:

- organizar lancamentos, categorias, contas a pagar e contas a receber;
- entender melhor seu caixa e suas obrigacoes financeiras;
- manter dados financeiros isolados e confiaveis;
- organizar as relacoes com clientes e outras contrapartes conforme os fluxos de CRM forem implementados;
- usar uma plataforma que una gestao financeira e relacionamento comercial sem a complexidade de um ERP completo.

Os fluxos e indicadores especificos de CRM serao documentados conforme forem priorizados.

## 20. Status atual do produto

O projeto ja possui base funcional com:

- backend FastAPI;
- frontend React/Vite;
- PostgreSQL via Docker Compose;
- migrations Alembic;
- autenticacao JWT;
- cadastro self-service;
- confirmacao de e-mail;
- trial e bloqueio por assinatura;
- renovacao manual por administrador;
- categorias;
- lancamentos;
- contas a pagar e receber;
- dashboard;
- importacao CSV/XLSX;
- exportacao CSV;
- area administrativa inicial;
- Contrapartes, como base para a evolucao de CRM.

Pontos que ainda merecem revisao antes de uso comercial amplo:

- revisao completa de UX com usuarios nao tecnicos;
- validacao de fluxos criticos em ambiente de producao;
- endurecimento de seguranca do frontend;
- revisao de textos e encoding da interface;
- acompanhamento de logs sem exposicao de dados sensiveis;
- politica operacional de backup e restore do banco;
- revisao final de isolamento multiempresa.

---

## 21. Ambientes de demonstracao

Ambiente publicado para demonstracao e testes:

- Frontend: https://gestivo.bubassoftware.com.br
- API: https://gestao-financeira-api-six.vercel.app
- Health check: https://gestao-financeira-api-six.vercel.app/health

Esse ambiente e destinado a demonstracao e validacao inicial. Nao deve receber clientes pagantes ou dados financeiros reais sem revisao operacional, seguranca, backup e monitoramento.

## 22. Anexo operacional para equipe tecnica

Embora este README seja uma apresentacao do produto, os comandos abaixo ajudam a equipe interna a subir o ambiente local.

Requisitos:

- Docker;
- Docker Compose;
- Git.

Preparar ambiente:

```bash
cp .env.example .env
```

Variaveis locais essenciais:

- `POSTGRES_PASSWORD`
- `DATABASE_URL`
- `JWT_SECRET_KEY`
- `OPENAI_API_KEY` para habilitar o Assistente financeiro local
- `OPENAI_MODEL` (opcional; o padrao e `gpt-6-luna`)
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` e os quatro `STRIPE_PRICE_ID_*` para habilitar cobranca mensal no ambiente de teste.

Veja [docs/STRIPE.md](docs/STRIPE.md) para cadastrar os Price IDs de teste, configurar o webhook e saber onde preencher as chaves. A chave publicavel nao e usada pelo Checkout hospedado. Mantenha chaves secretas somente no `.env` local ou em um gerenciador de segredos; nunca no frontend ou em arquivos versionados.

A chave da OpenAI deve ficar apenas no `.env`, que nao deve ser versionado. O Assistente consulta os dados financeiros da empresa autenticada em modo somente leitura. Usuarios com acesso limitado consultam apenas os lancamentos criados por eles.

Depois de adicionar a chave, atualize as variaveis do container com:

```bash
docker compose up -d --force-recreate backend
```

Subir containers:

```bash
docker compose up --build
```

Aplicar migrations:

```bash
docker compose exec backend alembic upgrade head
```

Processar a rotina operacional local de vencimento e exclusões agendadas:

```bash
docker compose exec backend python -m app.scripts.expire_subscriptions
```

Em produção, o cron diário da Vercel chama `/internal/cron/expire-subscriptions` e remove os perfis cuja retenção de 30 dias terminou.

Criar `platform_admin`:

```bash
docker compose exec backend python -m app.scripts.create_platform_admin --name "Nome Admin" --email admin@exemplo.com
```

O comando solicita a senha no terminal. Evite passar senha por argumento de linha de comando.

Servicos locais:

- Frontend: http://localhost:5173
- Backend: http://localhost:8000
- Health check: http://localhost:8000/health

Verificacoes uteis:

```bash
docker compose exec backend pytest
docker compose exec frontend npm test
docker compose exec frontend npm run build
```

## 23. Deploy de producao da API

O deploy de producao da API deve ser feito pelo GitHub Actions em
`.github/workflows/api-production-deploy.yml`. O objetivo do fluxo e impedir que
codigo novo chegue na Vercel antes de o banco receber as migrations Alembic.

Fluxo esperado ao fazer merge em `main`:

1. Rodar testes criticos do backend.
2. Solicitar o build remoto da API na Vercel, sem baixar as variaveis de producao no GitHub.
3. Durante o build Production, validar as variaveis da API e do Stripe, incluindo o uso de uma chave Stripe live.
4. No mesmo build, aplicar o Alembic e verificar o head contra o banco da aplicacao (`DATABASE_URL`). Erros impedem a publicacao.
5. No build Production do frontend, validar a origem HTTPS da API e usar o dominio publico documentado se nao houver override.

Secrets obrigatorios no GitHub:

- `VERCEL_TOKEN`
- `VERCEL_ORG_ID`
- `VERCEL_API_PROJECT_ID`
- `VERCEL_WEB_PROJECT_ID`

Variaveis obrigatorias no ambiente Production do projeto Vercel da API:

- `APP_ENV=production`
- `APP_DEBUG=false`
- `DATABASE_URL`
- `JWT_SECRET_KEY`
- `CRON_SECRET`
- `BACKEND_CORS_ORIGINS=https://gestivo.bubassoftware.com.br`
- `FRONTEND_URL=https://gestivo.bubassoftware.com.br`

Variavel opcional no ambiente Production do projeto Vercel da web:

- `VITE_API_URL=https://gestao-financeira-api-six.vercel.app`
- Sem override, esse e o endereco publico padrao. Nao configure uma URL de preview, um endereco local ou um segredo nesse campo (o valor e publicado no frontend).

Regras operacionais:

- O arquivo `.env` continua sendo apenas para ambiente local.
- Nunca versionar segredos reais de producao.
- Manter as variaveis de sistema da Vercel disponiveis no build (`VERCEL_ENV`). Nao sobrescrever o Build Command da API: o hook definido no `pyproject.toml` valida o ambiente e executa as migracoes apenas em Production.
- Nao rotacionar segredos existentes para recuperar o deploy sem checar os efeitos em sessoes, cron e Stripe.
- Desativar o auto-deploy Git da Vercel para o projeto da API em `main`; a API
  deve ser publicada apenas pelo workflow, para evitar corrida entre deploy e
  migration.
- Se uma migration falhar, o workflow deve parar antes de publicar a nova API.

O frontend de producao deve ser publicado pelo GitHub Actions em
`.github/workflows/frontend-production-deploy.yml`. O workflow valida os secrets
da Vercel, roda `npm test`, puxa as variaveis Production do projeto Vercel da
web e publica com `vercel deploy --prod`, deixando o build Vite rodar no
ambiente da Vercel.

Mudancas em `frontend/**` na `main` disparam o deploy da web. O workflow tambem
pode ser executado manualmente pelo GitHub Actions quando for necessario
republicar a interface sem alterar codigo.

Os comandos da Vercel no workflow da web devem rodar da raiz do repositorio,
pois o projeto Vercel `gestao-financeira-web` ja usa `frontend` como Root
Directory. Rodar a CLI dentro de `frontend` faz a Vercel procurar
`frontend/frontend`.

## 24. Documentos de referencia

- `PROJECT_CONTEXT.md`: fonte de verdade da direcao do produto, dos dominios financeiro e CRM, das regras de negocio e dos principios de implementacao.
- `AGENTS.md`: instrucoes obrigatorias para agentes de IA e colaboradores automatizados.

Antes de qualquer mudanca relevante, consulte esses documentos para preservar foco, seguranca, isolamento por empresa e precisao monetaria.
