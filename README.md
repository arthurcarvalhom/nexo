# Nexo

Aplicação Next.js 16 com autenticação Supabase, painel para gerenciar links e páginas públicas em `/{username}`.

O nome Nexo é provisório até confirmar disponibilidade de marca e domínio.

## Configuração local

1. Crie ou conecte seu projeto Supabase. Pela Vercel, você pode abrir **Storage → Marketplace → Supabase** e escolher **Create New** ou **Connect Existing**; a integração sincroniza as variáveis do Supabase ao projeto Vercel. O Supabase continua sendo o serviço de autenticação e banco; a Vercel hospeda o app.
2. Crie `.env.local` a partir do exemplo:

   ```powershell
   Copy-Item .env.example .env.local
   ```

   Preencha `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `NEXT_PUBLIC_SITE_URL` com os valores do projeto e a origem da aplicação. A chave antiga `NEXT_PUBLIC_SUPABASE_ANON_KEY` também é aceita. Nunca use `SUPABASE_SECRET_KEY` ou `service_role` no navegador nem no app.
3. Execute `supabase/schema.sql` no **SQL Editor** do painel Supabase. Alternativamente, com `psql` instalado e a URL de conexão do banco copiada de **Project Settings → Database**, aplique no PowerShell:

   ```powershell
   $env:SUPABASE_DB_URL = "postgresql://..."
   psql $env:SUPABASE_DB_URL -v ON_ERROR_STOP=1 -f supabase\schema.sql
   ```

   Não coloque a senha do banco no `.env.local` nem a compartilhe. O script habilita RLS e pode ser reaplicado; restrições incompatíveis com dados existentes fazem a aplicação falhar para evitar deixá-los sem validação.
4. Em **Authentication → URL Configuration**, defina `http://localhost:3000` como Site URL e permita `http://localhost:3000/auth/callback` como Redirect URL. Para produção, configure o domínio Vercel correspondente e atualize `NEXT_PUBLIC_SITE_URL`. A integração Vercel + Supabase também pode configurar URLs de preview.
5. Em **Authentication → Providers → Email**, habilite e configure autenticação por e-mail/senha. Com confirmação de e-mail ligada, o cadastro só libera acesso após a confirmação.
6. Instale dependências e rode:

   ```bash
   npm install
   npm run dev
   ```

## Fluxos

- Cadastro valida e-mail, senha e username e cria o perfil pelo trigger `auth.users`.
- Login usa Supabase Auth; o callback troca o código de confirmação por sessão.
- O painel verifica a sessão no servidor e oferece CRUD de perfil e links. As ações validam entradas e a autorização também é imposta pelas políticas RLS.
- `/{username}` consulta somente o perfil público e links ativos.

## Antes de publicar

Este workspace não contém credenciais: é necessário criar/conectar um projeto Supabase e configurar as variáveis públicas no projeto Vercel e, para desenvolvimento local, em `.env.local`. O envio de confirmação depende do serviço de e-mail no Supabase; configure SMTP e limites/monitoramento de taxa antes de abrir o cadastro ao público. Nunca coloque uma chave `service_role`/`SUPABASE_SECRET_KEY` no runtime do app. O nome Nexo ainda precisa de validação de domínio e marca antes do lançamento.
