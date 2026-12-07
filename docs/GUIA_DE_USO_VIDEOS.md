# Hospedar os vídeos do Guia de Uso

O navegador usa apenas a sessão do Gestivo para carregar `GET /usage-guide/videos/{1..11}`. O backend pode ler os arquivos privados do Drive com uma conta de serviço. O usuário final não acessa o Drive ou recebe links de vídeo e o repositório público não contém mídia, IDs ou chaves.

## Homologação local

1. Coloque os MP4 autorizados, na ordem das aulas, em `backend/.local-guide-videos/01.mp4` a `11.mp4`. O diretório é ignorado pelo Git.
2. No ambiente do backend local, configure `APP_ENV=local` e `GUIDE_VIDEO_LOCAL_DIR` com o caminho absoluto do diretório acessível pelo processo. Em Docker, monte essa pasta como volume somente leitura e configure o caminho interno.
3. Abra Ajuda → Guia de Uso com uma conta de empresa de teste. Confirme reprodução, alternância entre aulas e bloqueio do endpoint quando a sessão não está presente.

## Preview e produção

1. Habilite a API do Google Drive no projeto Google Cloud autorizado e use uma conta de serviço dedicada. Dê acesso de leitor somente aos 11 arquivos (ou à pasta exclusiva que os contém), sem tornar o conteúdo público. A política do Workspace precisa permitir esse compartilhamento.
2. No backend, configure como segredo `GUIDE_VIDEO_GOOGLE_CREDENTIALS_JSON` (JSON da conta de serviço; não compartilhe em chat nem faça commit) e `GUIDE_VIDEO_DRIVE_IDS_JSON` (objeto JSON com chaves de texto de "1" até "11" associadas aos IDs respectivos).
3. Primeiro valide o backend e frontend no preview, inclusive com uma conta do Gestivo sem login no Google. Promova somente após a validação. As variáveis são exclusivas do backend e não usam prefixo VITE.
4. Limite por arquivo: 4.000.000 bytes, em MP4. Para o conjunto atual isso cobre os 11 vídeos e mantém margem sob o [limite de resposta da Vercel](https://vercel.com/docs/functions/limitations). Se as aulas crescerem, use armazenamento privado com distribuição própria para streaming, em vez de elevar o limite da função.

Se a configuração faltar ou o provedor falhar, o endpoint devolve indisponibilidade e a tela permite tentar novamente. Não invente URLs públicas de backup.
