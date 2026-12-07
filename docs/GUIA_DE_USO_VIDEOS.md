# Vídeos do Guia de Uso do Gestivo

O Guia de Uso fica no menu Ajuda da área de clientes. O player HTML nativo usa arquivos MP4 hospedados junto do frontend, sem API intermediária, conta de serviço ou acesso ao Google Drive. A tela só monta o player depois que o usuário escolhe **Assistir aula**.

## Distribuição e privacidade

- O Vite copia `frontend/public/guide-videos/01.mp4` a `11.mp4` para `frontend/dist/guide-videos/`. A hospedagem estática existente da Vercel serve os arquivos por `/guide-videos/{NN}.mp4`.
- As gravações originais no Drive continuam privadas. Os arquivos de distribuição têm acesso público direto, mesmo que o menu do Guia esteja dentro do app. Use somente cópias autorizadas para distribuição pública, sem dados pessoais, credenciais nem dados financeiros reais.
- Use MP4 com vídeo H.264, áudio AAC quando houver e metadados de reprodução no início do arquivo (fast start). Mantenha a numeração e o catálogo em `frontend/src/lib/usageGuide.ts` sincronizados. Nenhuma configuração `GUIDE_VIDEO_*` é necessária.

## Liberar aulas revisadas

1. Grave ou revise cada aula numa conta de demonstração, incluindo o áudio. Revise cabeçalho, tabelas e campos da conta. Não use gravações que mostrem dados reais de empresa, usuários, folha, vendas ou lançamentos. Não altere as permissões do Drive original.
2. Nomeie a cópia autorizada de `01.mp4` até `11.mp4` conforme o número no catálogo. Adicione em `frontend/public/guide-videos/`, e liste no `frontend/guide-videos.manifest.json` somente os números revisados. Exemplo para duas aulas: `{"availableLessons": [1, 2]}`.
3. O manifesto começa vazio, e as aulas indisponíveis mostram **Vídeo em preparação**. O build falha se faltar um arquivo listado ou se a pasta contiver algo que não esteja listado. Não use essa pasta para armazenar materiais originais ou de revisão.

## Verificação

1. Rode `npm test` e `npm run build` em `frontend`. Confirme os MP4 liberados em `dist/guide-videos/`.
2. No ambiente local ou preview existente, entre com uma conta de teste e abra Ajuda → Guia de Uso. Confirme reprodução, troca de aula e posição de reprodução. A mídia deve carregar do próprio site.
3. Confirme uma resposta HTTP 200 com `Content-Type: video/mp4` e uma resposta 206 para uma solicitação de intervalo de bytes. Não é necessário login no Google.
