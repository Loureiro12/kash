# Release em produção (Supabase + EAS)

> **Identificador do app:** `com.andreloureiro.kash` nas duas plataformas (`com.kash.app` já estava registrado na Apple por outra conta; trocado antes de qualquer publicação). O esquema de deep link continua `kash://`.

> **Estado em 2026-10-07:** projeto Supabase `kash` (ref `sqpxugyjnlwpkzuxzcpg`, região `ca-central-1`) criado e ligado; migrações, Edge Function `delete-account`, `site_url`/redirects aplicados; `pg_cron` agendado (`kash-rollover-daily`, 03:05 UTC). Projeto EAS `@loureiro_12/kash` ligado, EAS Update configurado e variáveis de produção criadas. Keystore Android gerada e guardada no EAS; variáveis de produção/preview/development criadas; primeiros builds concluídos e testados contra a produção: Android preview (APK instalável) e produção (AAB para o Play), iOS preview (simulador). Links e downloads em https://expo.dev/accounts/loureiro_12/projects/kash/builds. Credenciais Apple feitas (time G58V8BP6VH); build iOS 1.0.0 (1) enviado ao App Store Connect (app id 6820170870, TestFlight). O nome "Kash" já existe na App Store: o registro ficou como "Kash (a67172)" e precisa de um nome definitivo único (ex.: "Kash Finanças") em App Store Connect → App Information antes da revisão. Falta: SMTP próprio (passo 1.5), envio Android (passo 2.5), ficha da loja (seção 4).

Checklist de uma vez só, na ordem. Só produção (sem staging). Tudo que precisa da sua conta está marcado com **[você]**; o resto já está no repositório.

## 1. Supabase — projeto de produção

1. **[você]** Crie o projeto em https://supabase.com/dashboard (região `sa-east-1` / São Paulo; guarde a senha do banco). Anote o **project ref** (20 letras na URL do projeto). *Feito: o projeto atual ficou em `ca-central-1` (Canadá). A região não muda depois; se quiser latência menor para usuários no Brasil, recrie em São Paulo antes de ter dados reais e repita os passos 1.3–1.4 e 2.3.*
2. **[você]** Token pessoal em https://supabase.com/dashboard/account/tokens → `export SUPABASE_ACCESS_TOKEN=...`.
3. Preencha `project_id` em `[remotes.production]` no `supabase/config.toml` com o ref.
4. Primeiro deploy, no seu terminal:
   ```bash
   export SUPABASE_PROJECT_REF=<ref>
   pnpm db:link            # pede a senha do banco; grava em supabase/.temp (gitignored)
   pnpm deploy:backend     # db push (migrações, sem seed) → functions deploy → config push (templates de e-mail, redirects, confirmação de e-mail)
   ```
   `pnpm config:push` roda `scripts/config-push.sh`, que aplica `site_url`/redirects do app e deixa a **confirmação de e-mail ligada** (o cadastro mostra "Confira seu e-mail" até confirmar). **Templates de e-mail ficam de fora por padrão**: o plano gratuito sem SMTP próprio recusa qualquer template customizado e o push inteiro falha. Depois do passo 1.5, rode `KASH_SMTP=1 pnpm config:push` (ou defina a variável `KASH_SMTP=1` no environment do GitHub) para enviar o template de recuperação com o deep link. Até lá, o e-mail padrão do Supabase funciona: ele redireciona para `kash://reset-password#access_token=…`, formato que o app também entende.
5. **[você]** No dashboard, Authentication → SMTP: configure um provedor (Resend, Postmark…). O SMTP padrão do Supabase limita a poucos e-mails por hora e não serve para usuários reais.
6. Confira no SQL Editor que a virada de mês está agendada: `select * from cron.job;` deve listar o job diário (criado pela migração inicial; `pg_cron` já vem habilitado nos projetos hospedados).
7. **[você]** Em Settings → API copie `Project URL` e `anon public key` (vão para o EAS no passo 2.3).
8. **Lembretes por e-mail** (Edge Function `send-reminders`, cron `kash-email-reminders` às 09:00 de Brasília). Depois do deploy das funções, uma vez só:
   ```bash
   SECRET=$(openssl rand -hex 32)   # mesmo valor nos dois lugares abaixo
   supabase secrets set --project-ref "$SUPABASE_PROJECT_REF" \
     RESEND_API_KEY=re_... \
     REMINDERS_FROM='Kash <nao-responda@mail.kash.app.br>' \
     APP_URL=https://www.kash.app.br \
     REMINDERS_CRON_SECRET="$SECRET"
   echo "$SECRET"
   ```
   No SQL Editor (troque `<SECRET>` pelo valor impresso):
   ```sql
   select vault.create_secret('https://<ref>.supabase.co', 'kash_project_url');
   select vault.create_secret('<SECRET>', 'kash_reminders_secret');
   ```
   - A API key do Resend precisa poder enviar pelo domínio do `REMINDERS_FROM` (ver o erro 550 do SMTP). Pode ser a mesma do SMTP.
   - Testar sem enviar: `curl -X POST https://<ref>.supabase.co/functions/v1/send-reminders -H "x-kash-cron: $SECRET" -d '{"dryRun":true}'` (lista quem receberia hoje). Sem o `dryRun`, envia de verdade.
   - Sem os segredos do Vault o cron não faz nada; sem `RESEND_API_KEY` a função responde 503.
   - Só recebe quem ligou "Lembrete de contas" no Perfil do Kash web (`profiles.email_reminder`, desligado por padrão). Um e-mail por pessoa por dia (`reminder_emails`).

9. **Importação com IA** (Edge Function `import-assist`, publicada junto com as outras): lê o PDF e sugere nomes/categorias em OFX/CSV. Uma vez só:
   ```bash
   supabase secrets set --project-ref "$SUPABASE_PROJECT_REF" ANTHROPIC_API_KEY=sk-ant-...
   # opcional: outro modelo (padrão claude-sonnet-5-5)
   # supabase secrets set --project-ref "$SUPABASE_PROJECT_REF" IMPORT_AI_MODEL=claude-sonnet-5-5
   # opcional: modelo das sugestões de nome em OFX/CSV (padrão claude-haiku-5-5, menor e mais barato)
   # supabase secrets set --project-ref "$SUPABASE_PROJECT_REF" IMPORT_AI_NAMES_MODEL=claude-haiku-5-5
   ```
   - Crie a chave **dentro de um workspace** (console.anthropic.com › Settings › Workspaces; depois API Keys › Create Key escolhendo o workspace). Chave de organização sem workspace exige também `ANTHROPIC_WORKSPACE_ID=<id do workspace>` nos segredos.
   - A chave fica só no servidor. Sem ela, a tela de importação avisa que a leitura de PDF não está disponível; OFX e CSV funcionam sem IA.
   - Limite: 30 chamadas por pessoa a cada 24 h, somando PDF e sugestões de nome (`ai_calls`, com `purpose` = `import` ou `names`; também serve para acompanhar o custo: `select date(created_at), purpose, count(*), sum(input_tokens), sum(output_tokens) from ai_calls group by 1, 2 order by 1 desc;`).
   - A política de privacidade (seção "Compartilhamento") já cita o envio do texto do PDF e das descrições de OFX/CSV (sem dados pessoais) à Anthropic.

9.1 **Assistente Kash** (Edge Function `assistant`, publicada junto com as outras): chat do app com o Claude sobre as finanças da pessoa. Usa a mesma `ANTHROPIC_API_KEY` do item 9; nada novo é obrigatório.
   ```bash
   # opcional: modelo (padrão claude-opus-5-5, o mais capaz; claude-sonnet-5-5 ou claude-haiku-5-5 custam menos)
   # supabase secrets set --project-ref "$SUPABASE_PROJECT_REF" ASSISTANT_AI_MODEL=claude-opus-5-5
   # opcional: quanto o modelo pensa antes de responder (low | medium | high; padrão medium)
   # supabase secrets set --project-ref "$SUPABASE_PROJECT_REF" ASSISTANT_AI_EFFORT=medium
   ```
   - Lançamento assistido: a função manda ao modelo a ferramenta `propor_lancamento` (esquema estrito com as categorias e as contas/cartões da pessoa); as propostas voltam ao app, que só lança quando a pessoa confirma.
   - Limite próprio: 40 perguntas por pessoa a cada 24 h (`ai_calls` com `purpose` = `assistant`; não gasta o limite da importação). Custo: a consulta do item 9 mostra os tokens por `purpose`.
   - Recusas por política são refeitas pelo servidor da Anthropic em outro modelo na mesma chamada (`fallbacks: "default"`, beta `server-side-fallback-2026-07-01`).
   - Foto do comprovante: a mesma função recebe `image` (base64, até 2 MB) junto com a última mensagem. Nada novo para configurar no servidor; no app, as permissões de câmera e fotos vêm do plugin `expo-image-picker` (build novo). Declarar **Fotos** na Privacidade do app (Apple) e na Segurança dos dados (Google): textos em `docs/loja-1.3.0.md`.
   - Privacidade: o app pede autorização na primeira vez; o resumo enviado não leva e-mail, celular, sobrenome nem número de cartão, e a conversa fica só no aparelho. A política (app e site) já cita o assistente.

9.4 **Conta compartilhada (1.4.0)** — migração `20261026000000_households` (troca as políticas de acesso de contas, cartões, parcelados, faturas, lançamentos, contas fixas e metas; testes em `supabase/tests/022_households.sql` e `packages/supabase-client/tests/household.test.ts`). Os avisos saem do próprio banco (`notify_household_tx` → `pg_net` → `https://exp.host/--/api/v2/push/send`), sem Edge Function nova. Para chegarem, o EAS precisa das credenciais de push: **iOS** `eas credentials -p ios` › Push Notifications (chave APNs, o EAS pode criar); **Android** chave JSON de conta de serviço do Firebase do Kash (Configurações do projeto › Contas de serviço) em `eas credentials -p android` › FCM V1. Teste com dois aparelhos reais: o simulador iOS não recebe push remoto.

9.3 **1.4.0** — backend antes do app (já em produção desde 28/11): `supabase db push` (migrações `20261023000000_tags_travel`, `20261024000000_debts`, `20261025000000_attachments`, que cria o bucket privado `receipts`) e `supabase functions deploy delete-account` (passa a apagar os comprovantes). O widget com números usa o App Group `group.com.andreloureiro.kash` (no app e na extensão): se o `eas build` não conseguir registrar o grupo sozinho, rode uma vez no terminal (interativo) e aceite atualizar as capacidades. O Android ganha o widget `KashSummary` (`react-native-android-widget`) e a entrada do app passa a ser `apps/mobile/index.ts`.

9.2 **Widget do iPhone** (`apps/mobile/targets/widget`, gerado no prebuild pelo `@bacons/apple-targets`): extensão `com.andreloureiro.kash.widget`. No **primeiro** build depois dele, rode `eas build -p ios --profile production` no terminal (interativo) e aceite criar o App ID e o perfil da extensão com o seu Apple ID; depois os builds seguem normais. O widget só abre links do app (`com.andreloureiro.kash://assistant` e `…://lancar?tipo=gasto`), sem dados.

10. **Login social (Apple e Google)**. Uma vez só; nada disso vai para o repositório. Referência: projeto `sqpxugyjnlwpkzuxzcpg`, URL de retorno do Supabase `https://sqpxugyjnlwpkzuxzcpg.supabase.co/auth/v1/callback`.
    - **Apple** (developer.apple.com › Certificates, Identifiers & Profiles):
      1. *Identifiers* › App ID `com.andreloureiro.kash` › marque **Sign In with Apple** (o `eas build` também tenta ligar sozinho, porque o `app.json` tem `usesAppleSignIn`).
      2. *Identifiers* › **+** › *Services IDs* (ex.: `br.app.kash.web`) › ligue Sign In with Apple › *Configure*: domínio `sqpxugyjnlwpkzuxzcpg.supabase.co` e Return URL acima. É o que a web e o Android usam.
      3. *Keys* › **+** › Sign In with Apple › baixe o `.p8` e anote o Key ID (Team ID: `G58V8BP6VH`).
      4. Gere o *client secret* (um JWT assinado com o `.p8`, vale no máximo 6 meses) com o gerador da documentação do Supabase (Login with Apple). **Lembrete no calendário para renovar antes de vencer**, senão o login da Apple pela web e pelo Android para.
      5. Supabase › Authentication › Sign In / Providers › **Apple**: ligar; *Client IDs*: `br.app.kash.web,com.andreloureiro.kash` (o segundo é o login nativo do iPhone); *Secret Key*: o JWT.
    - **Google** (console.cloud.google.com):
      1. *APIs e serviços* › *Tela de consentimento OAuth*: nome Kash, e-mail de suporte, domínio `kash.app.br`, links da política e dos termos. Publique o app (status "Em produção"); em teste só entram os e-mails cadastrados.
      2. *Credenciais* › *Criar ID do cliente OAuth* › **Aplicativo da Web**: origem `https://www.kash.app.br`; URI de redirecionamento: a URL de retorno do Supabase acima.
      3. Supabase › Providers › **Google**: ligar, colar Client ID e Client Secret.
    - Supabase › Authentication › **URL Configuration** › Redirect URLs: incluir `kash://auth-callback`, `com.andreloureiro.kash://auth-callback` e `https://www.kash.app.br/**` (o `config.toml` › `[remotes.production.auth]` tem a mesma lista).
    - **GitHub › Settings › Environments › `production`** (o deploy do backend envia a config de auth e, sem isto, falha em vez de apagar os provedores):
      - Variables: `SUPABASE_AUTH_EXTERNAL_APPLE_CLIENT_ID` = `br.app.kash.web,com.andreloureiro.kash` e `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` = o Client ID do Google.
      - Secrets: `SUPABASE_AUTH_EXTERNAL_APPLE_SECRET` = o JWT da Apple e `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` = o Client Secret do Google.
      - Ao renovar o JWT da Apple (a cada 6 meses), troque o secret no GitHub **e** no Supabase.
    - Mesmo e-mail em mais de um jeito de entrar (senha e Google, por exemplo): o Supabase junta na mesma conta quando o e-mail está confirmado.
    - Pendente para a App Store: ao excluir a conta de quem entrou com Apple, a Apple pede revogar o token (Sign in with Apple REST API › `revoke`). Ainda não é feito; ver item no CHANGELOG.

11. **Firebase (Analytics, Crashlytics, Performance)**. Sem a configuração, app e web funcionam normalmente, só sem coleta.
    - console.firebase.google.com › **Criar projeto** (ex.: `kash-app`) › ative o **Google Analytics** e escolha uma conta do Analytics. Em *Configurações do Analytics*, desligue o compartilhamento para anúncios e os Google Signals.
    - **Web** (site + Kash web): Configurações do projeto › *Seus apps* › **</>** (Web) › copie o `firebaseConfig`. Na Vercel (Settings › Environment Variables, Production), crie: `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`, `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` (o `G-…`) e `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`. Faça um novo deploy (as variáveis entram no build). Com elas, o banner de cookies aparece.
    - **iOS**: *Seus apps* › Apple › bundle id `com.andreloureiro.kash` › baixe o `GoogleService-Info.plist`. **Android**: *Seus apps* › Android › pacote `com.andreloureiro.kash` › baixe o `google-services.json`.
    - Os dois arquivos vão para o EAS como variáveis do tipo arquivo (não entram no Git):
      ```bash
      cd apps/mobile
      eas env:create --environment production --name GOOGLE_SERVICES_PLIST --type file --value ./GoogleService-Info.plist --visibility secret
      eas env:create --environment production --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --visibility secret
      ```
      Para testar localmente, copie-os para `apps/mobile/firebase/` (ignorada pelo Git). O `app.config.js` só liga o Firebase quando os dois existem.
    - **Crashlytics no iOS**: os símbolos (dSYM) sobem no build do EAS pelo script do Crashlytics; confira em Crashlytics › *dSYMs ausentes* depois do primeiro build. Para ver o primeiro relatório, abra o app do build de produção uma vez.
    - **Lojas**: atualize o *App Privacy* (App Store Connect) e a *Segurança dos dados* (Play Console): dados de uso do app, diagnósticos (falhas e desempenho) e ID do usuário (interno), coletados para análise e funcionalidade do app, **não** usados para rastreamento nem publicidade.

## 2. Expo / EAS — app

1. **[você]** `cd apps/mobile && eas login` (conta Expo), depois:
   ```bash
   eas init                     # cria o projeto no EAS e grava extra.eas.projectId no app.json
   eas update:configure         # grava updates.url no app.json (runtimeVersion já está como appVersion)
   ```
   Commit as duas linhas que esses comandos adicionam ao `app.json`.
2. Credenciais nativas (uma vez). Android: **feito**, a keystore foi gerada e fica no EAS (`eas credentials -p android` mostra e permite baixar um backup). iOS: **[você]**, precisa de uma conta no Apple Developer Program (US$ 99/ano) e login interativo com 2FA, por isso não dá para automatizar: `cd apps/mobile && eas credentials -p ios`, escolha *production*, entre com o Apple ID e deixe o EAS criar o certificado de distribuição e o perfil de provisionamento. Depois disso `eas build -p ios --profile production` funciona também pela CI.
3. Variáveis de produção (ficam no EAS, não no repositório):
   ```bash
   eas env:create --environment production --name EXPO_PUBLIC_SUPABASE_URL --value https://<ref>.supabase.co --visibility plaintext
   eas env:create --environment production --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value <anon key> --visibility plaintext
   ```
   (`preview`/`development` podem apontar para o mesmo projeto ou ficar sem valor para usar o `.env` local.)
4. Primeiro build de loja: `eas build --platform all --profile production` (perfil em `eas.json`; `autoIncrement` cuida de `buildNumber`/`versionCode`).
5. Envio iOS: `eas submit --platform ios --latest`. O perfil em `eas.json` só traz o `appleTeamId`; na primeira vez o EAS pede o Apple ID, procura o app no App Store Connect pelo bundle id e oferece criar o registro (nome, idioma, SKU) se não existir; depois grava o `ascAppId` sozinho. Pré-requisito: aceitar os contratos pendentes em https://appstoreconnect.apple.com → Agreements. Envio Android: `eas submit --platform android --latest` (faixa interna); o primeiro envio precisa ser manual pelo Play Console (criar o app e subir o AAB uma vez) e, para automatizar, uma service account do Google Play.
6. Updates só de JS depois do lançamento: `eas update --branch production --message "..."`. O canal `production` do build aponta para o branch `production`. Mudou dependência nativa, versão em `app.json` ou plugin? Então é build novo, não update (a `runtimeVersion` = versão do app garante que um update nunca cai num binário incompatível).

## 3. GitHub Actions

Crie o environment **production** no repositório e, nele:

| Tipo | Nome | Valor |
|---|---|---|
| secret | `SUPABASE_ACCESS_TOKEN` | token pessoal (passo 1.2) |
| secret | `SUPABASE_DB_PASSWORD` | senha do banco (passo 1.1) |
| variable | `SUPABASE_PROJECT_REF` | ref do projeto |
| secret | `EXPO_TOKEN` | token em https://expo.dev/accounts/<conta>/settings/access-tokens |

- `deploy-backend.yml` roda a cada push em `main` que mude `supabase/**` (migrações, functions, templates, config) e aplica em produção. Se faltar a variável ou algum secret no environment, o primeiro passo falha com a mensagem do que configurar.
- `release-app.yml` é manual (Actions → "Release do app (EAS)"): marque *build* para gerar binários de loja e/ou *update* para publicar o JS no canal `production`.
- `ci.yml` continua testando tudo contra um Supabase local (pgTAP, Vitest, Jest, drift dos tipos).

## 4. Antes de publicar

- [ ] Política de privacidade e termos publicados em URL pública (as lojas exigem link); o texto já está no app (`src/features/legal`).
- [ ] Exportar e excluir conta funcionam em produção (teste com uma conta real): Perfil → "Exportar meus dados" e "Excluir conta".
- [ ] Recuperação de senha: em clientes de e-mail que não tornam `kash://` clicável, o usuário não consegue tocar no link. Solução definitiva: um universal link `https://` (página estática que redireciona para o esquema) — exige domínio; pendente.
- [ ] App Store: capturas de tela, categoria Finanças, declaração de criptografia já marcada como isenta (`ITSAppUsesNonExemptEncryption=false`).
- [ ] Play Console: formulário de segurança de dados (coleta e-mail, dados financeiros inseridos pelo usuário; criptografados em trânsito; exclusão disponível no app).
- [ ] Rotação: o `anon key` é público por desenho (RLS protege os dados); o `service_role` nunca entra no app nem no repositório.

## 5. Android

Compilado e validado localmente no emulador Pixel 7 (debug, dev client): ícone adaptativo, splash, onboarding e login funcionam; notificações usam o canal `reminders`. Os builds de loja saem pelo EAS (passo 2.4), que também gera a keystore. A suíte Maestro completa está validada no iOS; no Android ver `apps/mobile/e2e/README.md`.

## 5.1 Versão 1.0.1 (Face ID)

O Face ID adicionou um módulo nativo (`expo-local-authentication`). A versão subiu para **1.0.1**, o que muda a `runtimeVersion`: updates OTA publicados a partir daqui só chegam a binários 1.0.1. Para entregar, gere e envie um build novo (`eas build -p ios --profile production` e `eas submit -p ios --latest`); quem está no 1.0.0 continua recebendo só updates do 1.0.0.

## 5.2 Próxima versão (hoje 1.4.0; a 1.3.0 foi aprovada na App Store, iOS build 17)

As mudanças do app vão se acumulando em `apps/mobile/CHANGELOG.md` › "Próxima versão". A versão em `app.json` já está em **1.1.0**, então nenhum `eas update` alcança quem está no 1.0.1 por engano. **Não publique updates até o build 1.1.0 estar nas lojas.**

Quando decidir lançar:
1. Backend primeiro (o app 1.1.0 usa `email_reminder` e a importação): merge em `main` ou `pnpm deploy:backend`, os segredos dos lembretes (item 1.8) e o da IA da importação (item 1.9).
   - Antes do build, teste num aparelho de verdade o "Abrir com o Kash" (PDF do e-mail do banco no iOS; "Abrir com" no Android) e um PDF com senha: o leitor do PDF vem da CDN (jsdelivr, `pdfjs-dist@4.10.38`), então precisa de internet.
   - 1.2.0: a migração `20261022000000_bill_from_recurring` (função `link_bill_payment` e coluna `bills.paid_tx_linked`) precisa estar em produção **antes** do app, senão "Virar conta fixa" de uma assinatura já cobrada no mês falha ao sincronizar. Também publique a Edge Function `assistant` (foto do comprovante).
2. Builds: `cd apps/mobile && eas build -p all --profile production` (build number / version code sobem sozinhos).
3. Envio: `eas submit -p ios --latest` e `eas submit -p android --latest` (Android na faixa de teste interno primeiro).
4. Nas lojas, cole os textos de `docs/loja-1.4.0.md` (novidades, descrição, palavras-chave, notas da revisão e privacidade).
5. Depois de publicado: renomeie a seção do CHANGELOG para "1.1.0" e abra uma nova "Próxima versão". Correções só de JS para o 1.1.0 voltam a poder ir por `eas update --branch production --environment production`.

## 6. Fluxo do dia a dia

1. Mudou o banco? Nova migração em `supabase/migrations`, `pnpm db:reset`, `pnpm db:types`, testes; o merge em `main` aplica em produção.
2. Mudou só JS? Merge e rode o workflow de release com *update*.
3. Mudou algo nativo? Suba a versão em `app.json`, rode o workflow com *build*, envie para as lojas.
