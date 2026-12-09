export interface LegalSection {
  heading: string;
  body: string;
}

export interface LegalDoc {
  title: string;
  updatedAt: string;
  sections: LegalSection[];
}

/** Conteúdo placeholder — substituir pelo texto jurídico real. */
export const LEGAL_DOCS = {
  terms: {
    title: 'Termos de uso',
    updatedAt: 'Atualizado em 1 de outubro de 2026',
    sections: [
      { heading: '1. O que é o Kash', body: 'O Kash é um app de organização financeira pessoal. Você lança seus gastos manualmente; não movimentamos dinheiro nem acessamos suas contas bancárias.' },
      { heading: '2. Sua conta', body: 'Você é responsável por manter sua senha segura. Menores de 18 anos podem usar o app com ciência de um responsável.' },
      { heading: '3. Uso aceitável', body: 'Não use o Kash para atividades ilegais ou para tentar acessar dados de outras pessoas.' },
      { heading: '4. Encerramento', body: 'Você pode excluir sua conta a qualquer momento em Perfil → Excluir conta. Todos os dados são apagados em até 30 dias.' },
    ],
  },
  privacy: {
    title: 'Privacidade',
    updatedAt: 'Atualizado em 9 de dezembro de 2026',
    sections: [
      { heading: 'Quais dados coletamos', body: 'Nome, e-mail e os lançamentos que você cadastra. Se você entra com Apple ou Google, recebemos deles só o nome e o e-mail, nunca a senha. Não coletamos dados bancários nem localização.' },
      { heading: 'Como usamos', body: 'Apenas para mostrar seus relatórios, metas e lembretes dentro do app. Não vendemos nem compartilhamos com anunciantes.' },
      {
        heading: 'Importação com IA (opcional)',
        body: 'Quando você pede para o Kash ler o PDF de uma fatura e autoriza o uso da IA, o texto dos lançamentos é enviado à Anthropic, fornecedora do modelo de IA, só para identificar data, descrição, valor e parcelas. Antes do envio, o Kash tira do texto CPF, endereço, número do cartão, código de barras e o seu nome. O arquivo PDF e a senha dele não saem do seu aparelho. Arquivos OFX e CSV são lidos no aparelho, sem IA; se você autorizar, só a descrição das compras que o Kash ainda não reconhece (sem números longos, CPF, cartão e o seu nome; Pix e transferências não vão) é enviada para sugerir nomes e categorias.',
      },
      {
        heading: 'Assistente com IA (opcional)',
        body: 'O assistente do Kash (balão no Início) responde suas perguntas sobre finanças com o Claude, modelo de IA da Anthropic. Na primeira vez ele pede sua autorização; depois, a cada pergunta, vão para a Anthropic a pergunta, as mensagens anteriores da conversa e um resumo dos seus dados no Kash (saldos, cartões e faturas, gastos por categoria, parcelas, contas fixas, metas e os lançamentos dos últimos 60 dias). Não enviamos seu e-mail, celular, sobrenome nem números de cartão. A Anthropic processa esses dados só para gerar a resposta e não os usa para treinar modelos. A conversa não é guardada nos nossos servidores: fica só no seu aparelho, e "Nova conversa" apaga. As respostas são geradas por IA e não substituem orientação profissional. Se você mandar a foto de um comprovante ou nota fiscal para lançar, a imagem é reduzida no aparelho e vai para a Anthropic junto com a pergunta, só para ler o lançamento: não é guardada no seu aparelho nem nos nossos servidores. Comprovantes podem ter dados impressos (como o CPF na nota); o assistente é instruído a não repeti-los. A análise do mês (aba Análise, no app) usa o mesmo resumo e a mesma autorização: só é feita quando você toca em "Gerar análise", e o resultado fica só no seu aparelho.',
      },
      {
        heading: 'Conta compartilhada (opcional)',
        body: 'Ao entrar numa conta compartilhada (por convite), a outra pessoa passa a ver e lançar nas contas, cartões, contas fixas e metas que vocês marcarem como do casal, e no que for lançado nelas. Seus dados pessoais só ficam visíveis para ela (só leitura) se você escolher mostrar. A cada lançamento no compartilhado, ela recebe um aviso no celular com o seu primeiro nome, a descrição e, se ela quiser, o valor; para isso guardamos um identificador de notificação do seu aparelho (Expo Push, que entrega pela Apple e pelo Google). Ao sair, o que é do casal fica com a outra pessoa, inclusive o que você lançou nas contas do casal.',
      },
      {
        heading: 'Comprovantes anexados (opcional)',
        body: 'a foto que você anexa a um lançamento fica guardada no armazenamento do Supabase, num espaço privado que só a sua conta acessa (nem outras pessoas, nem links públicos). Você pode remover a qualquer momento; ela também é apagada quando você zera os dados ou exclui a conta. A exportação de dados traz o caminho do arquivo, não a foto.',
      },
      {
        heading: 'Quem me deve (opcional)',
        body: 'o nome que você dá a quem te deve (ex.: "João") e o valor ficam guardados na sua conta, só para você ver e receber o lembrete de cobrar. Use só o nome ou apelido; o Kash não entra em contato com essas pessoas: a mensagem de cobrança é enviada por você, pelo app que escolher.',
      },
      {
        heading: 'Dados de uso, falhas e desempenho',
        body: 'O app envia ao Google (Firebase Analytics, Crashlytics e Performance) quais telas e recursos são usados, relatórios de falha e tempos de carregamento, para manter o app estável e melhorá-lo. Nunca vão valores, nomes de lançamentos, seu e-mail ou seu nome; você é identificado só por um código interno, e não usamos identificador de anúncios. Desligue quando quiser em Perfil › Compartilhar dados de uso.',
      },
      { heading: 'Onde ficam', body: 'Em servidores criptografados no Brasil, conforme a LGPD.' },
      { heading: 'Seus direitos', body: 'Você pode exportar ou apagar seus dados quando quiser, direto no app.' },
    ],
  },
} satisfies Record<string, LegalDoc>;

export type LegalDocKey = keyof typeof LEGAL_DOCS;
