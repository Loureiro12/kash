# Kash 1.4.0 — textos e checklist das lojas

Textos prontos para colar na App Store Connect e na Google Play Console. Os limites de cada campo estão entre parênteses e já foram conferidos.
A 1.3.0 (aprovada na App Store, build 17) está em [`loja-1.3.0.md`](loja-1.3.0.md); o que mudar aqui vale a partir da 1.4.0. O que mudou nesta versão está em [`apps/mobile/CHANGELOG.md`](../apps/mobile/CHANGELOG.md); o passo a passo técnico em [`docs/release.md`](release.md) › 5.2.

---

## App Store (iOS)

### Novidades desta versão (até 4.000)

```
Novidades desta versão:

• Conta compartilhada do casal: convide seu par, dividam contas, cartões, contas fixas e metas, e recebam um aviso a cada gasto ou entrada. Cada um escolhe o que vê, e o que é só seu continua só seu.
• Retrospectiva do mês: no começo de cada mês, veja quanto entrou, quanto saiu, onde mais gastou e compare com o mês anterior. Compartilhe como imagem, com ou sem os valores.
• "E aí Siri, lançar no Kash": diga "gastei 30 no Uber" e confirme num toque.
• Guarde o comprovante: anexe a foto da nota a qualquer lançamento.
• Tags e modo viagem: junte os gastos de uma viagem ou de um evento e veja quanto saiu, por dia e por categoria.
• Quem me deve: anote empréstimos e contas divididas, receba o lembrete no dia e cobre com uma mensagem pronta.
• Widget com números: quanto saiu hoje e quanto sobra no mês, na tela inicial e na tela bloqueada.
• Crie uma categoria nova sem sair do lançamento.
• Nova aba Análise: seus números e uma leitura do mês feita por IA, com o que vai bem, onde prestar atenção e dicas.
• Perfil na barra de baixo, reorganizado para achar tudo mais rápido.
• Correções e melhorias.
```

### Texto promocional (até 170)

Pode ser trocado a qualquer momento, sem nova revisão.

```
Novo: o Assistente Kash responde se vale a pena comprar, onde economizar e lança gastos que você escreve. Tudo com os seus números.
```

### Subtítulo (até 30)

```
Gastos, cartões e metas
```

### Palavras-chave (até 100, separadas por vírgula, sem espaço)

```
finanças,orçamento,controle financeiro,cartão,fatura,parcelas,economizar,dinheiro,casal,widget
```

"gastos" e "metas" saíram porque já estão no subtítulo (a Apple não soma palavra repetida); entraram "casal" e "widget".

### Descrição (até 4.000)

```
Sua grana, sem mistério.

O Kash junta cartões, contas, parcelas, contas fixas e metas num app só. Lance um gasto em 3 toques e saiba sempre quanto sobra até o fim do mês.

CONTA DO CASAL
Convide quem divide a vida com você. Contas, cartões, contas fixas e metas do casal ficam visíveis para os dois, e cada gasto ou entrada chega como aviso no celular do outro. Cada um escolhe o que vê, e o que é só seu continua só seu.

LANCE DO SEU JEITO
• Em 3 toques, com o teclado do celular e um calendário para a data
• Escrevendo para o assistente: "gastei 30 no Uber"
• Pela foto da nota fiscal ou do comprovante do Pix
• Falando com a Siri: "lançar no Kash"
• E guarde a foto do comprovante no lançamento

ASSISTENTE KASH
Tire dúvidas sobre o seu dinheiro numa conversa: "vale a pena comprar um celular de R$ 2.000 em 10x?", "onde dá pra economizar?", "quanto posso gastar por dia até o fim do mês?". O assistente olha seus saldos, faturas, parcelas, contas fixas e metas antes de responder. Também dá pra lançar escrevendo, como "gastei 30 no Uber": você confere e toca em Lançar.

CARTÕES E PARCELAS
• Fatura atual, limite usado e disponível de cada cartão
• Compras parceladas em até 24x, inclusive as que você fez antes de usar o Kash
• Fatura fechada todo mês, com aviso e pagamento pela conta

RELATÓRIOS
• Gastos do dia, da semana e do mês, comparados com o período anterior
• "No ritmo atual, você fecha o mês em…": saiba antes de passar do limite
• Gastos por categoria mês a mês e onde você mais gastou

PREVISÃO
Veja o que já está comprometido nos próximos 6 meses com contas fixas e parcelas, antes de assumir uma nova compra.

METAS
Viagem, celular novo, reserva de emergência. Guarde um pouco por vez, receba lembrete no dia do depósito e veja quando você chega lá.

E MAIS
• Contas correntes, poupança, carteira e investimentos
• Transferência entre contas sem bagunçar os gastos
• Contas fixas com lembrete antes do vencimento
• Limite mensal, inteiro ou separado entre cartão e o resto
• Importe a fatura do cartão (PDF, mesmo com senha) ou o extrato da conta (OFX, CSV)
• Alertas ao chegar a 80% do limite, quando o ritmo do mês vai estourar e quando uma categoria sai do normal
• Resumo da semana no domingo e retrospectiva do mês para compartilhar
• Assinaturas encontradas, com aviso quando ficam mais caras
• Tags e modo viagem: o total de uma viagem ou de um evento
• Quem me deve: empréstimos e contas divididas, com lembrete para cobrar
• Widget com o gasto de hoje e o que sobra no mês, na tela inicial e na tela bloqueada
• Categorias com nome e cor do seu jeito
• Entre com Apple, Google ou e-mail
• Face ID, tema claro e escuro, ocultar valores
• Use também no computador: kash.app.br, com a mesma conta e os mesmos dados

SEUS DADOS SÃO SEUS
O Kash não pede senha de banco e nunca mexe no seu dinheiro: você lança o que quiser ou importa um arquivo. Exporte seus dados, zere tudo ou exclua a conta quando quiser, direto no app.
```

### Notas para a revisão da Apple (App Review Information › Notes)

Preencha a senha da conta de demonstração antes de enviar.

```
Demo account (already filled with sample data):
E-mail: dedeloureiro003@gmail.com
Password: <PREENCHER>

What's new in 1.4.0:
1. Shared couple account (Profile > "Conta compartilhada"): one person invites the other with an 8-letter code. Accounts, cards, bills and goals marked "Compartilhar com…" are visible and editable by both; each new entry in them sends a push notification to the other person. Personal data stays private unless the owner chooses to show it (read-only). A second demo account to test it: see below.
2. Monthly recap (Home, first days of the month; or Report > a past month): a shareable card; "Esconder valores" hides amounts before sharing.
3. Siri: "Lançar no Kash" asks what to log ("gastei 30 no Uber") and opens a confirmation sheet in the app; nothing is saved until the user taps "Lançar".
4. Receipt attachment: open a saved entry > "Anexar comprovante". The photo is stored privately in the user's account (Supabase Storage) and deleted with the account.
5. Tags and travel mode (Report > "Tags e modo viagem"); "Quem me deve" (Accounts > "A receber") to track money friends owe, with reminders and a share sheet to send a message.
6. Widgets: "Gastos do Kash" shows today's spending and what is left of the monthly budget (hidden when "ocultar valores" is on; redacted on the Lock Screen while locked).

Account deletion: Profile > "Excluir conta". The app does not connect to bank accounts; all data is entered or imported by the user.
```

### Privacidade do app (App Store Connect › App Privacy)

Revise antes de enviar, porque o assistente envia dados financeiros a um fornecedor (Anthropic):
- **Informações financeiras** e **Conteúdo do usuário** (as perguntas ao assistente): coletados, vinculados à pessoa, finalidade **Funcionalidade do app**, sem rastreamento.
- **Conteúdo do usuário › Fotos ou vídeos**: coletado, vinculado à pessoa, finalidade **Funcionalidade do app**, sem rastreamento. Dois usos: a foto enviada ao assistente para ler o lançamento (não guardada) e o comprovante anexado ao lançamento (guardado no Supabase Storage, privado).
- Para a Apple, dados que um parceiro processa por você contam como coletados pelo app.

---

## Google Play (Android)

No Android não há Siri (o widget com números existe, `KashSummary`), e o "Zerar meus dados" já saiu na 1.1.0: as notas abaixo não mencionam esses itens.

### Novidades da versão (até 500)

```
• Conta compartilhada do casal, com aviso a cada gasto.
• Widget do Kash com o gasto de hoje e o que sobra no mês.
• Retrospectiva do mês, para ver e compartilhar.
• Guarde o comprovante no lançamento.
• Tags e modo viagem; quem me deve, com lembrete de cobrar.
• Categoria nova sem sair do lançamento; Perfil na barra.
• O teclado não cobre mais os campos.
```

### Descrição curta (até 80)

```
Cartões, parcelas e metas num app só, com um assistente que entende sua grana.
```

### Descrição completa (até 4.000)

```
Sua grana, sem mistério.

O Kash junta cartões, contas, parcelas, contas fixas e metas num app só. Lance um gasto em 3 toques e saiba sempre quanto sobra até o fim do mês.

CONTA DO CASAL
Convide quem divide a vida com você. Contas, cartões, contas fixas e metas do casal ficam visíveis para os dois, e cada gasto ou entrada chega como aviso no celular do outro. Cada um escolhe o que vê, e o que é só seu continua só seu.

LANCE DO SEU JEITO
• Em 3 toques, com o teclado do celular e um calendário para a data
• Escrevendo para o assistente: "gastei 30 no Uber"
• Pela foto da nota fiscal ou do comprovante do Pix
• Por um link ou atalho, sem abrir o menu
• E guarde a foto do comprovante no lançamento

ASSISTENTE KASH
Tire dúvidas sobre o seu dinheiro numa conversa: "vale a pena comprar um celular de R$ 2.000 em 10x?", "onde dá pra economizar?", "quanto posso gastar por dia até o fim do mês?". O assistente olha seus saldos, faturas, parcelas, contas fixas e metas antes de responder. Também dá pra lançar escrevendo, como "gastei 30 no Uber": você confere e toca em Lançar.

CARTÕES E PARCELAS
• Fatura atual, limite usado e disponível de cada cartão
• Compras parceladas em até 24x, inclusive as que você fez antes de usar o Kash
• Fatura fechada todo mês, com aviso e pagamento pela conta

RELATÓRIOS
• Gastos do dia, da semana e do mês, comparados com o período anterior
• "No ritmo atual, você fecha o mês em…": saiba antes de passar do limite
• Gastos por categoria mês a mês e onde você mais gastou

PREVISÃO
Veja o que já está comprometido nos próximos 6 meses com contas fixas e parcelas, antes de assumir uma nova compra.

METAS
Viagem, celular novo, reserva de emergência. Guarde um pouco por vez, receba lembrete no dia do depósito e veja quando você chega lá.

E MAIS
• Alertas ao chegar a 80% do limite, quando o ritmo do mês vai estourar e quando uma categoria sai do normal
• Resumo da semana no domingo e retrospectiva do mês para compartilhar
• Assinaturas encontradas, com aviso quando ficam mais caras
• Tags e modo viagem: o total de uma viagem ou de um evento
• Quem me deve: empréstimos e contas divididas, com lembrete para cobrar
• Widget com o gasto de hoje e o que sobra no mês
• Contas correntes, poupança, carteira e investimentos
• Transferência entre contas sem bagunçar os gastos
• Contas fixas com lembrete antes do vencimento
• Limite mensal, inteiro ou separado entre cartão e o resto
• Importe a fatura do cartão (PDF, mesmo com senha) ou o extrato da conta (OFX, CSV)
• Abra a fatura ou o extrato direto do app do banco ou do e-mail
• Categorias com nome e cor do seu jeito
• Entre com Google, Apple ou e-mail
• Desbloqueio por digital, tema claro e escuro, ocultar valores
• Use também no computador: kash.app.br, com a mesma conta e os mesmos dados

SEUS DADOS SÃO SEUS
O Kash não pede senha de banco e nunca mexe no seu dinheiro: você lança o que quiser ou importa um arquivo. Exporte seus dados, zere tudo ou exclua a conta quando quiser, direto no app.
```

### Segurança dos dados (Play Console › Conteúdo do app › Segurança dos dados)

A versão 7 foi recusada porque o **telefone** (Perfil › Dados pessoais › Celular) não estava declarado. Preenchimento completo, conferido com o código:

**Coleta e segurança**
- O app coleta ou compartilha algum dos tipos de dados exigidos? **Sim**
- Os dados são criptografados em trânsito? **Sim**
- Os usuários podem pedir a exclusão dos dados? **Sim** (no app, em Perfil › Excluir conta, e em https://www.kash.app.br/excluir-conta)

**Tipos de dados** (em todos: *Coletado* = sim, *Compartilhado* = **não**, *Processado de forma temporária* = não)

| Categoria › tipo | Obrigatório ou opcional | Finalidades |
|---|---|---|
| Informações pessoais › **Nome** | Opcional | Funcionalidade do app, Gerenciamento da conta |
| Informações pessoais › **Endereço de e-mail** | Obrigatório | Funcionalidade do app, Gerenciamento da conta, Comunicações do desenvolvedor (lembretes por e-mail, se ligados) |
| Informações pessoais › **Número de telefone** | Opcional | Gerenciamento da conta |
| Informações pessoais › **IDs de usuário** | Obrigatório | Funcionalidade do app, Gerenciamento da conta, Análise |
| Informações financeiras › **Histórico de compras** | Obrigatório | Funcionalidade do app |
| Informações financeiras › **Outras informações financeiras** (saldos, cartões, faturas, metas) | Obrigatório | Funcionalidade do app |
| Mensagens › **Outras mensagens no app** (perguntas ao assistente) | Opcional | Funcionalidade do app |
| Fotos e vídeos › **Fotos** (comprovante anexado ao lançamento, guardado; e a foto enviada ao assistente) — *Processado de forma temporária* = **não** | Opcional | Funcionalidade do app |
| Atividade no app › **Interações com o app** | Opcional | Análise |
| Informações e desempenho do app › **Registros de falhas** | Opcional | Análise |
| Informações e desempenho do app › **Diagnóstico** | Opcional | Análise |
| IDs de dispositivo ou outros › **IDs de dispositivo ou outros** | Opcional | Funcionalidade do app (token de push), Análise |

Por que cada um:
- **Telefone, nome e e-mail:** Perfil › Dados pessoais e o login.
- **IDs de usuário:** id da conta, também enviado ao Firebase.
- **Informações financeiras:** os lançamentos, saldos, cartões e metas, guardados no Supabase; um resumo vai para o assistente.
- **Mensagens:** as perguntas ao assistente vão para a Anthropic, que processa por nós. Fornecedor que processa em nome do app **não** conta como compartilhamento para o Google.
- **Atividade, falhas, diagnóstico e IDs de dispositivo:** Firebase Analytics, Crashlytics e Performance (o id de instância do app). São opcionais porque a pessoa desliga em Perfil › Compartilhar dados de uso.
- **Fotos:** o comprovante que a pessoa anexa a um lançamento fica guardado no Supabase Storage (privado, apagado com a conta), por isso **não** é temporário. A foto enviada ao assistente vai para a Anthropic só para ler o lançamento.
- **Conta compartilhada:** o token de push do aparelho (Expo) entra em **IDs de dispositivo ou outros**, finalidade **Funcionalidade do app** (além de Análise, do Firebase). O que a pessoa lança no compartilhado é visto pela outra pessoa da conta, por escolha dela (não é "compartilhamento com terceiros" no sentido do Google).
- **Quem me deve:** nomes e valores de quem deve à pessoa entram em **Outras informações financeiras** (ficam só na conta dela; o Kash não contata ninguém).
- **Não coletados:** localização, contatos, arquivos (OFX, CSV e PDF são lidos no aparelho; do PDF só vai o texto dos lançamentos, já coberto em Informações financeiras) e ID de publicidade (desligado no `firebase.json`).

Em **Conteúdo do app › ID de publicidade**, responda **Não**.

### Acesso ao app (Play Console › Conteúdo do app › Acesso ao app)

Use a mesma conta de demonstração das notas da Apple (e-mail e senha).

---

## Checklist de lançamento

**Antes dos builds**
- [x] `pnpm typecheck`, `pnpm lint`, `pnpm test` e `pnpm test:backend` passando.
- [x] Backend em produção: migração `20261022000000_bill_from_recurring` e função `assistant` com foto (publicados em 26/11).
- [x] Backend em produção **antes do app**: migrações `20261023000000_tags_travel`, `20261024000000_debts` e `20261025000000_attachments` (bucket `receipts`), e a função `delete-account` (apaga os comprovantes).
- [x] Migração `20261026000000_households` em produção antes do app (RLS nova: rodar `pnpm test:backend` contra o local antes).
- [x] **Push pelo servidor (conta compartilhada):** credenciais no EAS (conferido em 01/12: **iOS** chave de push `7D3ZQMXWQA`; **Android** chave FCM V1 `firebase-adminsdk-fbsvc@kash-2e1a3`). iOS: `eas credentials -p ios` › Push Notifications › criar ou usar uma chave APNs. Android: no Firebase do Kash, Configurações › Contas de serviço › gerar a chave JSON; depois `eas credentials -p android` › Google Service Account Key para FCM V1. Sem isso, o app registra o aparelho, mas os avisos não chegam.
- [ ] App Group `group.com.andreloureiro.kash` (widget com números): o primeiro `eas build -p ios` depois dele pode precisar ser interativo para o EAS registrar o grupo no app e na extensão do widget.
- [x] `app.json` em **1.4.0** (a 1.3.0 foi aprovada com o build 17 e fechou: os builds 18 a 20 da 1.3.0 foram recusados no envio).

**Builds e envio**
- [ ] iOS: `cd apps/mobile && eas build -p ios --profile production --auto-submit`.
- [ ] Android: `cd apps/mobile && eas build -p android --profile production` (versionCode 11, o EAS soma sozinho; o último no EAS é 10) e enviar o `.aab` à Play Console › Teste interno (o EAS ainda **não tem** a conta de serviço do Google Play, então o `--auto-submit` não funciona; dá para cadastrar em `eas credentials -p android` › Google Service Account Key for Play Store Submissions).
- [ ] Testar no TestFlight e na faixa interna, com **dois aparelhos e duas contas** para a conta do casal:
  - conta do casal: convite pelo link, conta compartilhada, lançar num aparelho e receber o aviso no outro, visão "Só casal", pessoal só leitura, sair;
  - foto do comprovante com notas reais; comprovante anexado (ver, trocar, remover);
  - "E aí Siri, lançar no Kash" (iPhone); widgets com números (iPhone e Android);
  - alertas e resumo da semana (permissão de notificações); retrospectiva (compartilhar com e sem valores);
  - tags e modo viagem; quem me deve (cobrar e recebi); assinaturas;
  - **Android:** teclado nos sheets (cartão, conta, lançamento) e no login; telas do sistema em português no iPhone.

**Nas lojas**
- [ ] App Store Connect › Informações do app › **Idioma principal: Português (Brasil)**.
- [ ] Colar as Novidades, a **descrição nova** (com a conta do casal) e as notas da revisão acima; palavras-chave podem continuar as da 1.2.0.
- [ ] Privacidade do app (Apple): acrescentar **Fotos** e **Telefone**. Segurança dos dados (Google): acrescentar **Fotos** (**não** temporário: o comprovante anexado fica guardado) e o uso **Funcionalidade do app** em IDs de dispositivo (token de push).
- [ ] Preencher a senha da conta de demonstração nas notas da revisão e no Acesso ao app.
- [ ] Conta do casal na revisão: criar uma **segunda conta de demonstração** já ligada à primeira (ex.: `dedeloureiro003+par@gmail.com`), ou avisar nas notas que ela é enviada a pedido.

**Depois de publicado**
- [ ] Renomear a seção "Próxima versão" do CHANGELOG para "1.4.0" e abrir uma nova.
- [ ] `pnpm demo:reset dedeloureiro003@gmail.com` de tempos em tempos para a demo não envelhecer.
