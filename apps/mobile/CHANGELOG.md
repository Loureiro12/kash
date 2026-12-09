# Kash (app) — histórico de versões

As melhorias do app ficam acumuladas em **Próxima versão** e vão juntas para as lojas num build novo.
Com `runtimeVersion = appVersion`, um `eas update` só alcança binários da mesma versão do `app.json`:
com o `app.json` em 1.4.0, nenhum update chega a quem está na 1.3.0 por engano.
Checklist de lançamento em `docs/release.md` › 5.2.

## Próxima versão — 1.4.0 (em preparação, vai junto para as duas lojas)

Base: iOS 1.3.0 build 17 (commit `091a91c`, aprovado na App Store). A 1.3.0 fechou para novos builds na Apple; os builds 18 a 20 (1.3.0) foram recusados no envio por isso.

- **Perfil na barra de baixo**: a barra agora tem **Perfil** (com a inicial da pessoa). Antes, o Perfil só abria tocando no avatar do Início, e pouca gente descobria. Metas saiu da barra e abre pelo card do Perfil, com botão de voltar.
  - **Perfil reorganizado por assunto:** dados da pessoa (toque edita), atalhos grandes para **Metas** e **Conta do casal**, "Meu dinheiro" (limite, categorias, tags e modo viagem, importar, exportar), "Avisos", "App e segurança", "Ajuda", e no fim, separada e explicada, a "Zona de cuidado" (zerar e excluir).
- **Atalhos no Início** embaixo do saldo: **Análise**, **Lançamentos**, **Metas** e **Previsão**, para chegar nas principais ferramentas num toque.
- **Análise** (antigo Relatório; abre pelo atalho e pelo card do Início): no topo, a **análise do mês feita pela IA** (Claude): um status (Indo bem / Atenção / Alerta), um título, um resumo com os números da pessoa e de 3 a 5 pontos (o que vai bem, onde prestar atenção e dicas práticas com valor). Só gera quando a pessoa toca em "Gerar análise" (o mesmo aceite de envio do resumo à Anthropic do assistente); a última fica salva no aparelho, com "Atualizar". Limite de 6 análises a cada 24 h, separado das perguntas ao assistente. Abaixo, "Seus números": dia, semana, mês, categorias, limite dividido, previsão e tags.
  - **Web:** o item Relatório do menu virou **Análise**, com o mesmo card da IA no topo (a análise fica salva no navegador).
  - **Backend:** a Edge Function `assistant` ganhou o modo `analysis` (resposta em JSON com structured outputs, uso registrado em `ai_calls` com purpose `analysis`). **Precisa publicar a função** (`pnpm functions:deploy`) antes do build ir para as lojas.
- **Boas-vindas com escolha de tema:** o primeiro passo do primeiro acesso agora pergunta "Como você prefere o Kash?", com uma miniatura do tema **Escuro** e do **Claro**. O tema muda na hora em que a pessoa toca e é salvo na conta (dá pra trocar depois em Perfil). As boas-vindas passam a ter 4 passos: tema, contas, cartão e limite. O Kash web ganhou o mesmo passo.
- **Cartões: todos os cartões juntos.** Com 2 ou mais cartões, o topo da tela mostra quanto saiu no mês somando todos, uma barra dividida na cor de cada cartão, quanto e quantos % foi em cada um (toque abre o cartão) e o limite usado somado, com o disponível.
- **Início avisa quando passou do limite:** o card principal fica vermelho, com ícone de alerta, "Você passou do limite do mês", quanto passou ("R$ X acima") e quantos dias faltam pro mês virar. Dentro do limite, continua verde com quanto ainda dá pra gastar.
- **Categorias com a parte de cada uma nos gastos do mês** (Perfil › Categorias): porcentagem, valor e uma barra na cor da categoria, para quem teve gasto no mês. Mesma conta do Relatório (sem entradas, pagamento de fatura nem transferências).
- **Início mais simples**, sem uma parede de números logo de cara. O destaque passa a ser **quanto ainda dá pra gastar até o fim do mês** (com a barra do limite e "Gastou R$ X de R$ Y"); o saldo vira uma linha que abre Contas; as **próximas contas** mostram só as 2 mais urgentes (faturas e contas fixas juntas, por data); os últimos lançamentos, 3. Hoje/esta semana, a divisão cartão × restante e a **Previsão** foram para o **Relatório**; as ações rápidas saíram (o "+" da barra lança, Metas fica no Perfil).
- **Contas › Fixas: editar e excluir à vista.** Cada conta fixa ganhou os botões de lápis (abre a edição) e lixeira (pede confirmação no diálogo do Kash e exclui). Antes, só dava pra editar ou excluir segurando o card, e quase ninguém descobria. Contas pessoais da outra pessoa do casal não mostram os botões. Editar vale daqui pra frente: os pagamentos já lançados não mudam, e a edição avisa isso (app e web).
- **Contas › Fixas:** ao marcar ou desmarcar uma conta como paga, o card mostra um carregando no meio até o servidor confirmar, e o toque fica bloqueado nesse meio tempo (antes dava para tocar de novo sem saber se tinha salvado).
- **Contas:** "+ Adicionar conta" e "+ Nova conta fixa" subiram para o alto da lista (antes ficavam no fim, depois de todas as contas).
- **Sair da conta pede confirmação** ("Sair da conta?" com Sair / Cancelar), em vez de deslogar no primeiro toque. Usa o **diálogo novo do Kash** (`Dialog` no design system, com `useDialog().confirm(...)`), no lugar do alerta do sistema.
- **Correção (Android):** os botões do widget ("Lançar gasto", "Perguntar") e o link do convite do casal (`com.andreloureiro.kash://…`) não abriam o app: o Android só registrava o esquema `kash://`. O `app.json` agora declara os dois esquemas (no iOS o Expo já incluía o do bundle id).
- **Correção (iOS):** o app fechava ao abrir quando compilado com o Xcode 27 (SDK do iOS 27), que exige o ciclo de vida por cena (UIScene). O plugin `plugins/withSceneLifecycle.js` liga a cena padrão do Expo no Info.plist e no AppDelegate. O build 21 (1.4.0) tem esse problema; use o 22 em diante.
- **Correção:** ações enviadas ao servidor sem data escolhida usavam a data em UTC; entre 21h e meia-noite no Brasil iam com a data de amanhã. Agora usam a data local.
- **Conta compartilhada do casal** (Perfil › Conta compartilhada):
  - **Convite:** código de 8 letras ou link `com.andreloureiro.kash://convite?codigo=…`, que vale 7 dias; até 2 pessoas.
  - **O que é compartilhado:** contas, cartões, contas fixas e metas marcadas "Compartilhar com…". Os dois veem e lançam; lançamentos, parcelas e faturas herdam isso da conta ou do cartão. Dá para compartilhar algo que já existe abrindo e ligando.
  - **Avisos:** cada gasto ou entrada no compartilhado avisa a outra pessoa por push, mesmo com o app fechado. Ela escolhe se recebe do casal, de tudo que vê, ou nada, e se o valor aparece. Uma importação gera um aviso só.
  - **Visão:** cada um escolhe a sua (Tudo / Meu + casal / Só casal), no Perfil ou no chip do Início. Também escolhe se mostra o pessoal à outra pessoa (só leitura: ela vê, mas não altera nem lança).
  - **Na lista:** os lançamentos mostram "casal" ou o nome de quem lançou.
  - **Sair:** o compartilhado fica com quem ficou. Excluir a conta faz o mesmo, inclusive pelo painel.
  - **Zerar e exportar:** "Zerar meus dados" apaga só o pessoal; a exportação traz o seu e o do casal, nunca o pessoal da outra pessoa.
  - **Backend:** migração `20261026000000_households` (RLS nova em contas, cartões, parcelados, faturas, lançamentos, contas fixas e metas; push via `pg_net` para o Expo Push). Push no app (`expo-notifications`, token do Expo) exige as credenciais de push no EAS.
- **Retrospectiva do mês** ("Seu outubro"): quanto entrou e saiu, quanto sobrou, onde mais gastou (3 categorias), maior gasto, dias sem gastar, como ficou o limite e a comparação com o mês anterior. Compartilhável como imagem, com a opção "Esconder valores" (só porcentagens). Aparece no Início nos primeiros 7 dias do mês, chega por notificação no dia 1º às 10h (preferência "Resumos da semana e do mês") e fica no Relatório ao ver um mês fechado. Novo módulo nativo `react-native-view-shot`.
- **"Lançar no Kash" pela Siri** (voz ou digitando): a Siri pergunta o que lançar ("gastei 30 no Uber no Nubank") e o app abre direto numa confirmação curta, sem o chat, com Lançar / Editar / Descartar. Também pelo link `com.andreloureiro.kash://lancar?texto=…` (automações e Android). Sem autorização da IA ainda, abre o assistente para pedir antes.
- **Tags e modo viagem**: marque lançamentos com uma tag ("Viagem Floripa") e veja o total, por dia e por categoria (Relatório › Tags e modo viagem). O modo viagem põe a tag sozinha em todo lançamento novo até o dia escolhido; o Início mostra quanto já foi. A tag aparece na linha do lançamento. Não vale para compra parcelada. Migração `20261023000000_tags_travel`.
- **Quem me deve** (Contas › A receber): empréstimos e contas divididas, com total a receber, atrasados, lembrete no dia de cobrar, "Cobrar" (mensagem pronta para o WhatsApp) e "Recebi" (lança a entrada na conta, ou só marca; dá para desfazer). "Dividir com amigos" num lançamento já salvo calcula a parte de cada um. Migração `20261024000000_debts` (inclui exportação e "Zerar dados").
- **Widget com números**: "Gastos do Kash" no iPhone (pequeno, médio e tela bloqueada) e o primeiro widget do Android: gasto de hoje, quanto sobra no limite do mês, barra e atalhos Lançar / Perguntar. Respeita "ocultar valores"; na tela bloqueada do iPhone os valores só aparecem desbloqueado. iOS: App Group `group.com.andreloureiro.kash`; Android: `react-native-android-widget` (entrada do app agora é `index.ts`).
- **Comprovante anexado ao lançamento**: em um lançamento salvo, "Anexar comprovante" (câmera ou galeria). A foto fica no Supabase Storage (bucket privado `receipts`, pasta por pessoa), com miniatura, tela cheia, trocar e remover. "Zerar dados" e "Excluir conta" apagam os arquivos. Migração `20261025000000_attachments`; a função `delete-account` foi atualizada.
- **Categoria nova sem sair do lançamento**: o chip "+ Nova" no fim das categorias cria a categoria ali mesmo (nome e cor) e já a seleciona.
- **Correção (Android):** o teclado cobria campos e botões nos sheets (cadastrar cartão, conta, lançar) e nas telas de login, cadastro e assistente. O app roda edge-to-edge e o Android não encolhe a tela; agora o espaço do teclado é reservado e o campo focado rola até ficar visível.

### Texto de "Novidades" para as lojas

> Novidades desta versão:
> • Análise do mês feita por IA: o que vai bem, onde prestar atenção e dicas, com atalho no Início.
> • Perfil na barra de baixo, reorganizado para achar tudo mais rápido.
> • Conta compartilhada do casal: convide quem você ama, dividam contas, cartões, contas fixas e metas, e recebam um aviso a cada gasto.
> • Retrospectiva do mês: veja seu mês num card e compartilhe, com ou sem os valores.
> • "E aí Siri, lançar no Kash": diga o gasto e confirme num toque.
> • Tags e modo viagem: junte os gastos de uma viagem ou de um evento e veja quanto saiu.
> • Quem me deve: anote empréstimos e contas divididas, receba o lembrete e cobre com uma mensagem pronta.
> • Widget com números: gasto de hoje e quanto sobra no mês, também no Android.
> • Guarde a foto do comprovante no lançamento.
> • Crie uma categoria nova sem sair do lançamento.
> • Android: o teclado não cobre mais os campos.
> • Pequenas correções.

## 1.3.0 — iOS build 17 (aprovado na App Store, commit `091a91c`)

Base: iOS 1.2.0 build 14 (commit `3662e6e`).

- **Assinaturas detectadas** (Contas › Fixas): o Kash encontra as cobranças que se repetem todo mês nos seus lançamentos (streaming, academia, apps), mostra quanto custam no ano e se o preço subiu.
  - **Virar conta fixa** cria a conta com lembrete e previsão. Se a cobrança do mês já foi lançada, a conta já entra como paga, ligada a ela, sem lançar de novo; desmarcar depois não apaga o gasto.
  - **Ignorar** tira a sugestão.
  - **Preço maior** vira alerta ("Netflix ficou mais cara").
  - **Assistente:** também passa a conhecer essas cobranças.
  - **Backend:** migração `20261022000000_bill_from_recurring`, que precisa ir para produção antes do app.
- **Alertas de gastos e resumo da semana** (Perfil › Preferências, ligados por padrão; precisam da permissão de notificações):
  - **Limite:** aviso ao chegar a 80% do limite do mês e ao passar dele (também do cartão e do restante, se o limite for dividido), com quanto sobra por dia.
  - **Ritmo:** "no ritmo atual, o mês fecha em…", quando a projeção passa do limite.
  - **Categoria:** quando uma categoria fica bem acima do normal na semana.
  - **Resumo:** no domingo às 19h, quanto saiu na semana, onde mais gastou e o que sobra no mês.
  - **Como funciona:** cada aviso vem uma vez só (no máximo um por vez) e toca para abrir o relatório ou a categoria. Tudo é calculado no aparelho, sem servidor novo.
- **Lançar pela foto do comprovante** (Assistente › botão de câmera, ou o botão de leitura ao lado da descrição em Lançar gasto): tire ou escolha a foto da nota fiscal, do cupom, do recibo ou do comprovante de Pix/cartão. O Claude lê o valor total, o lugar, a data e a categoria e devolve o cartão de confirmação (Lançar / Editar / Descartar). A foto é reduzida no aparelho e não fica guardada em lugar nenhum. Novos módulos nativos `expo-image-picker` e `expo-image-manipulator`, com permissões de câmera e fotos pedidas só na hora. A política de privacidade cita a foto; declarar Fotos nas lojas (`docs/loja-1.3.0.md`).
- **Lançar gasto, entrada e transferência mais rápido**:
  - **Valor:** o teclado numérico próprio, que ocupava metade do sheet, saiu. Agora o valor é digitado no teclado numérico do celular, que já abre sozinho num lançamento novo. Os números continuam entrando pelos centavos (1450 = R$ 14,50), e o botão Salvar fica sempre visível acima do teclado.
  - **Data:** o botão de data abre um calendário do mês, com atalhos Hoje, Ontem e Anteontem, e não deixa escolher o futuro. Antes era preciso voltar dia a dia.
  - **Troca de tipo:** a Transferência ganhou o mesmo seletor Gasto · Entrada · Transferência, então dá para voltar. O valor, a descrição e a data vão junto na troca.
  - **Sugestão pela descrição:** ao digitar uma descrição já usada ("iFood", "Uber"), o app sugere a categoria e a conta/cartão daquela vez, sem trocar o que você escolheu à mão.
- **Idioma do app no iPhone: português do Brasil.** Antes o app era marcado como inglês, e as telas do sistema (câmera, galeria de fotos, botões dos pedidos de permissão) apareciam em inglês. Agora são `CFBundleDevelopmentRegion`/`CFBundleLocalizations` = pt-BR no app.json, mais o plugin `plugins/withPortugueseRegion.js` (região do projeto Xcode). Exige build novo.

### Texto de "Novidades" para as lojas

> Novidades desta versão:
> • Assinaturas: o Kash encontra as cobranças que se repetem todo mês, mostra quanto custam no ano e avisa quando ficam mais caras. Um toque e elas viram conta fixa.
> • Alertas de gastos: o Kash avisa quando você chega a 80% do limite, quando o ritmo do mês vai estourar e quando uma categoria sai do normal. E todo domingo chega o resumo da semana.
> • Lance pela foto: fotografe a nota ou o comprovante e o Kash preenche o lançamento para você conferir.
> • Lançar ficou mais rápido: o valor usa o teclado do celular, a data abre um calendário e o app sugere a categoria pela descrição.
> • O app agora aparece todo em português no iPhone, inclusive câmera e fotos.
> • Pequenas correções.

## 1.2.0 — iOS build 14 (aprovado na App Store, commit `3662e6e`)

Base: iOS 1.1.0 build 12 (commit `cb22f16`) e Android 1.1.0 versionCode 5 (commit `10a19eb`).

- **Relatório por dia, semana e mês** (Início › "Hoje" e "Esta semana", ou o card Gastos do mês): quanto saiu e entrou no período, comparação com o anterior (no período atual, até o mesmo ponto: "a semana passada até quarta"), ritmo contra o limite (o mensal proporcional: dia = mês ÷ dias, semana = 7 dias; no mês atual, "no ritmo atual você fecha o mês em…"), média dos períodos anteriores, dia de maior gasto, por categoria e maiores gastos. Gráfico com os dias (toque numa barra abre o dia) e navegação para períodos anteriores. A semana começa na segunda.
- **Carregamento sem dados de exemplo**: ao abrir o app (e logo depois do login), o Início mostra um esqueleto no formato da tela até seus dados chegarem, em vez de valores de exemplo por um instante. Lançamentos, Relatório, Previsão e Categoria também esperam os dados, e o lançamento pelo Toque Atrás só abre depois deles.
- **Zerar meus dados** chega ao iPhone (no Android já foi na 1.1.0).
- **Assistente Kash (IA)**: balão no canto do Início abre um chat com o Claude (Anthropic) para perguntar sobre as próprias finanças ("vale a pena comprar um celular em 10x?", "onde economizo?", "quanto posso gastar por dia?"). Responde com os números da pessoa: saldos, cartões e faturas, gastos do mês e por categoria, limite, parcelas e contas fixas dos próximos meses, metas e os lançamentos dos últimos 60 dias. Pede autorização na primeira vez; não envia e-mail, celular, sobrenome nem número de cartão; a conversa fica só no aparelho ("Nova conversa" apaga). **Lançamento assistido**: "gastei 45 no iFood no Nubank", "300 num fone em 3x", "recebi o salário ontem" viram cartões de confirmação (até 5 por mensagem) com valor, descrição, categoria, conta/cartão, data e parcelas; nada é salvo sem tocar em **Lançar** (Editar abre o sheet de lançamento já preenchido; Descartar ignora). O assistente só pode escolher entre as categorias e as contas/cartões da pessoa (ferramenta com esquema estrito), e o app confere de novo antes de lançar. 40 perguntas por dia. Backend: Edge Function `assistant` (mesma `ANTHROPIC_API_KEY` da importação; `docs/release.md` › 9.1). Política de privacidade atualizada (app e site).
- **Widget do Kash no iPhone** (iOS 17+): tela inicial pequeno (abre o assistente) e médio (Perguntar e Lançar gasto), e na tela bloqueada (redondo e retangular). Não mostra valores, só abre o app. Nova ação **Perguntar ao Kash** no app Atalhos, Siri, Spotlight, botão de Ação e Toque Atrás. O chat espera os dados carregarem antes de enviar (aberto pelo widget com o app fechado). Novo target nativo (`targets/widget`, via `@bacons/apple-targets`) e extensão `com.andreloureiro.kash.widget`: exige build novo, e o primeiro `eas build` cria a assinatura da extensão (interativo, com o Apple ID).
- **Correção (servidor, vale também para a 1.1.0):** faturas em PDF grandes (≈ 100 lançamentos, vários cartões) não eram lidas: a resposta da IA era cortada em 8 mil tokens e voltava pela metade. A função `import-assist` agora pede pouco raciocínio (`effort: low`), aceita até 32 mil tokens em streaming e, se ainda assim a resposta vier cortada, devolve um erro claro em vez de uma fatura incompleta.

### Texto de "Novidades" para as lojas

> Novidades desta versão:
> • Relatórios do dia, da semana e do mês: veja quanto gastou, com o quê, compare com o período anterior e saiba se está no ritmo do seu limite.
> • Atalhos "Hoje" e "Esta semana" no Início.
> • Widget do Kash na tela inicial e na tela bloqueada: abra o assistente ou lance um gasto com um toque.
> • Assistente Kash: pergunte se vale a pena fazer uma compra, onde dá pra economizar ou como estão seus gastos, e receba uma resposta com os seus números. Também dá pra lançar escrevendo: “gastei 45 no iFood” — é só conferir e tocar em Lançar.
> • Abertura mais limpa: enquanto seus dados carregam, você vê um esqueleto da tela em vez de números provisórios.
> • Zerar meus dados: recomece do zero sem criar outra conta (Perfil).
> • Pequenas correções.

## 1.1.0 — iOS build 12 (App Store) · Android versionCode 5

Base: builds 1.0.1 (iOS 6, Android 3), feitos no commit `9ea8010`.

- **Primeiro acesso guiado**: quem cria a conta passa por boas-vindas em 3 passos (contas com o saldo de hoje, cartão opcional, limite mensal) e encontra no Início o card **Primeiros passos** (conta, 1º gasto, cartão, conta fixa, meta), que marca sozinho e pode ser escondido (volta pelo Perfil). Mesmo estado da web: quem concluiu num lugar não vê de novo no outro.
- **Transferência entre contas** (Contas › Transferir, ou a opção "Transferência" em Lançar gasto): move o dinheiro de uma conta para outra sem contar como gasto nem entrada; aparece numa linha só ("Corrente → Poupança"), tem filtro em Lançamentos e pode ser editada ou excluída (com desfazer).
- **Sincronização em tempo real**: o que você lança ou muda no Kash web (ou em outro celular) aparece no app na hora, sem precisar puxar a tela. Ao voltar do segundo plano, o app se atualiza sozinho.
- **Lembrete por e-mail** no Perfil › Preferências: opt-in, e-mail às 9h com contas e faturas que vencem em 2 dias e os depósitos de metas do dia. Independente da notificação push e sincronizado com o Kash web. Precisa do backend publicado (migração `20261012000000_email_reminders` + função `send-reminders`).
- **Relatório com os meses reais**: o gráfico de 6 meses e a comparação com o mês anterior usam os lançamentos de verdade (antes os 5 meses anteriores eram valores de exemplo). Sem gastos no mês anterior, mostra "Sem gastos em <mês> pra comparar".
- **Importar fatura e extrato** (Cartões › Importar fatura, Contas › Importar extrato ou o link no fim de Lançamentos): PDF da fatura, OFX ou CSV, com revisão antes de entrar: "Só parceladas" ou "Tudo" (fatura do mês ou do mês passado), nome editável (o original do banco fica guardado), categoria por lançamento, aviso de possível duplicado e desfazer. Os nomes trocados viram regra para as próximas importações. Mesmo backend da web (migração `20261016000000_imports` + função `import-assist`).
  - **PDF com senha**: o app detecta ao escolher o arquivo e pede a senha; o PDF é aberto no próprio celular (pdf.js num WebView invisível) e só o texto, sem CPF, endereço, número do cartão e nome, vai para a IA, com autorização. Depois de 3 senhas erradas, mostra as alternativas (baixar de novo ou OFX/CSV).
  - **Transferências no extrato**: "aplicação poupança", "mesma titularidade" ou Pix para o próprio nome entram como transferência para a outra conta (não contam como gasto nem entrada); se o outro lado já está no Kash, ele vira a outra perna, sem duplicar. Na revisão, qualquer linha pode virar "⇄ Para/De <conta>".
  - **Sugerir nomes com IA em OFX/CSV** (opcional, mesma autorização do PDF): só os nomes de compras que o Kash ainda não conhece vão para a IA, sem dados pessoais; as sugestões aparecem com o selo "IA" para conferir e, importadas, viram regra (a mesma loja não volta para a IA).
  - **Compras do mês com conferência**: no modo "Tudo" (e no extrato), o que você já lançou não entra em dobro. A revisão mostra lado a lado o que está no arquivo e no Kash ("Já estão no Kash": manter o seu, corrigir com o arquivo ou importar também), avisa o que é só parecido ("É o mesmo") e lista o que está no Kash mas não veio no arquivo. No extrato da conta, o pagamento de fatura e as contas fixas pagas pelo Kash também são conferidos, e o extrato pode vir em PDF (a IA lê com a regra de sinal do extrato: saída positiva, entrada negativa).
  - **Categoria das marcadas** muda as saídas de uma seção de uma vez, e as colunas de um CSV desconhecido ficam lembradas para o próximo arquivo do mesmo banco.
  - **Abrir com o Kash**: no app do banco ou no e-mail, "Compartilhar/Abrir em…" › Kash abre a importação com o arquivo já escolhido (PDF, OFX e CSV; iOS e Android).
  - Novas dependências nativas (`expo-document-picker`, `react-native-webview`) e tipos de documento no `app.json`: exige build novo, não vai por OTA.
  - Privacidade no app ganhou a seção "Importação com IA (opcional)".
- **Limite mensal dividido** (Perfil › Limite mensal › "Separar cartão e o restante"): uma meta para a fatura do mês dos cartões e outra para débito, Pix e dinheiro; o total é a soma. O Início mostra as duas barras. Pagar a fatura pela conta não conta no restante (a compra já está no cartão). Mesma configuração da web (migração `20261018000000_card_budget`). A tela do limite ficou sem a barra de abas, para o teclado caber inteiro.
- **Gastos por categoria** (Relatório › toque numa categoria): no estilo da Previsão, barras dos últimos 6 meses (toque escolhe o mês), total com a comparação com o mês anterior, quanto a categoria pesa nos gastos do mês, média por lançamento, "Onde você mais gastou" e os lançamentos do mês (toque edita). Chips no topo trocam de categoria. Também na web (`/app/relatorio/<categoria>`).
- **Entrar com Apple e Google** (login e cadastro): no iPhone, "Continuar com Apple" usa a folha nativa; o Google (e a Apple no Android) abre o login do provedor numa janela segura do sistema e volta para o app. Mesmo login na web. Quem entra só por Apple/Google vê em Segurança "Você entra com …" no lugar de "Alterar senha". Novos módulos nativos (`expo-apple-authentication`, `expo-web-browser`) e a capacidade Sign In with Apple: exige build novo. Configuração na Apple, no Google e no Supabase: `docs/release.md` › 1.10 (migração `20261019000000_social_login`).
  - **Falta antes da loja:** revogar o token da Apple ao excluir a conta (exigência da Apple para quem oferece Sign in with Apple).
- **Firebase Analytics, Crashlytics e Performance**: eventos de uso (sem valores, nomes ou e-mail; a pessoa só pelo id interno), telas vistas, relatórios de falha (inclusive erros de tela, com "Tentar de novo") e desempenho (abertura do app, carregamento dos dados, leitura de PDF e cada chamada ao servidor). Sem identificador de anúncios (não pede rastreamento à Apple). Perfil › **Compartilhar dados de uso** desliga as três coletas. Exige build novo (React Native Firebase 27, frameworks dinâmicos no iOS) e os arquivos do Firebase no EAS (`docs/release.md` › 1.11).
- **Zerar meus dados** (Perfil, também na web; no Android 1.1.0, no iPhone só na 1.2.0): recomeça do zero sem criar outra conta. Apaga contas, cartões, faturas, lançamentos, parcelados, contas fixas, metas, importações e nomes aprendidos; categorias e limite mensal voltam ao padrão e as boas-vindas aparecem de novo. Mantém login, nome, celular, tema e lembretes. Confirmação digitando ZERAR, com atalho para exportar os dados antes. Migração `20261021000000_reset_my_data` (backend antes do app).
- **Lançar pelo Toque Atrás do iPhone** (e Siri, app Atalhos, Spotlight, botão de Ação): ações "Lançar gasto" e "Lançar entrada" do Kash (App Intents) abrem o app direto no lançamento, já no tipo certo; com Face ID ligado, pede o desbloqueio antes. Como configurar está em Perfil › Ajuda. Também pelo link `com.andreloureiro.kash://lancar?tipo=gasto|entrada` (atalho "Abrir URL", automações). Código Swift novo (`plugins/quick-add/KashQuickAdd.swift`): exige build novo.
- O texto do lembrete push passou a "Notificação 2 dias antes do vencimento", para diferenciar do e-mail.
- **Correção:** Perfil e Ajuda mostravam "1.0.0" fixo; agora mostram a versão real do app.

### Texto de "Novidades" para as lojas

> Novidades desta versão:
> • Começo guiado: em 3 passos o Kash fica pronto pra usar, com um checklist dos primeiros passos.
> • Transferência entre contas: passe dinheiro da corrente pra poupança sem bagunçar seus gastos.
> • Tempo real: o que você lança no computador aparece no celular na hora (e vice-versa).
> • Lembrete por e-mail: ligue em Perfil › Preferências e receba às 9h as contas e faturas que vencem em 2 dias.
> • Importe a fatura do cartão (PDF, mesmo com senha) ou o extrato da conta (OFX/CSV): revise, renomeie e traga as parcelas em aberto sem digitar nada.
> • Limite separado para o cartão e para o resto (débito, Pix, dinheiro), sem contar o pagamento da fatura duas vezes.
> • Gastos por categoria: veja mês a mês quanto foi para cada categoria e onde você mais gastou.
> • Entre com Apple ou Google, sem precisar de mais uma senha.
> • Relatório mais fiel: o gráfico dos últimos meses agora usa os seus lançamentos de verdade.
> • Use o Kash também no computador: www.kash.app.br (mesma conta, mesmos dados).
> • Pequenas correções.

## 1.0.1

- Desbloqueio com Face ID / Touch ID / digital (módulo nativo → build novo).
- Previsão: tocar num mês recalcula total, divisão, limite e acumulado (build iOS 6 / Android 3).

## 1.0.0

- Primeira versão: lançamentos, cartões e parcelas (inclusive compras antigas), contas, contas fixas, metas, relatório, previsão, categorias, cores personalizadas, lembretes push, exportar dados e excluir conta.
