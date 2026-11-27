# Rumo ao IBGE — cronograma de estudos (Luis, Iris, William e quem mais entrar)

Site estático (HTML/CSS/JS puro) + uma função `/api/data` opcional para sincronizar os três.

## Subir na Vercel
1. Coloque esta pasta num repositório do GitHub (ou rode `npx vercel` dentro dela).
2. Na Vercel: **Add New → Project →** escolha o repositório → Deploy. Não precisa de build.
3. (Para sincronizar entre os três celulares) No projeto: **Storage → Create / Marketplace → Upstash Redis** (plano grátis) → conecte ao projeto → **Redeploy**.
4. Cada um abre o site, escolhe seu perfil e, em **Ajustes**, digita o MESMO "código da turma" (funciona como senha).

Sem o passo 3 o site funciona normalmente; os dados ficam salvos no navegador de cada um (e dá para fazer backup em Ajustes).

## Editar o conteúdo
Tudo está em `js/data.js`: datas, assuntos, metas de questões, opções de Pomodoro e mensagens do dia.
Os 30 tópicos de Conhecimentos Técnicos foram montados a partir dos Manuais do Recenseador de censos anteriores:
ajuste os títulos conforme o sumário da apostila oficial da Cesgranrio.

## Perfis
O site já vem com Luis, Iris e William. Qualquer pessoa cria um perfil novo pelo botão **+** no topo (nome, personagem animado e cor). Máximo de 8. Com o código da turma conectado (Ajustes), os perfis e o progresso aparecem para todos. Cada um edita ou exclui só o próprio perfil.

## Tema e telas
Botão no topo (e em Ajustes) alterna Automático / Claro / Noturno, e a escolha fica salva. O layout se adapta: celular (menu fixo embaixo), tablet e desktop (duas colunas no dia).
Em Ajustes dá para editar ou excluir qualquer perfil; os excluídos podem ser restaurados com o progresso intacto.
