// Projetos reais. Números saem dos READMEs, do código e do LinkedIn; não invente métrica.

interface Metric {
  value: number;
  suffix: string;
  label: string;
}

/** Um passo do caminho que o dado percorre no projeto. */
export interface FlowStep {
  name: string;
  detail: string;
}

/** Demonstração pública, com uma conta de teste que pode aparecer no site. */
interface Demo {
  url: string;
  user: string;
  password: string;
  notice: string;
  steps: string[];
  /** O que acontece depois do último passo. */
  after: { title: string; text: string };
}

export interface Project {
  slug: string;
  name: string;
  client: string;
  category: 'API' | 'Produto' | 'Cliente' | 'Mobile' | 'Ferramenta';
  year: number;
  role: string;
  stack: string[];
  /** Cor do projeto. O texto por cima é sempre preto, então ela precisa ser clara. */
  color: string;
  tagline: string;
  challenge?: string;
  approach?: string[];
  /** Trabalho do time inteiro: a página fala "o que o time fez". */
  team?: boolean;
  flowTitle?: string;
  flow?: FlowStep[];
  /** O vídeo em texto. Com ele, a página abre no vídeo e dispensa desafio, caminho e abordagem. */
  filmText?: string[];
  metrics: Metric[];
  /** Aparece na home. */
  featured?: boolean;
  /** Situação atual, quando ajuda a ler o projeto. */
  status?: string;
  /** Site no ar, quando existe. */
  live?: string;
  liveLabel?: string;
  demo?: Demo;
  /** Repositório público, quando existe. */
  repo?: string;
}

export const projects: Project[] = [
  {
    slug: 'emprega-co',
    name: 'Emprega.co',
    client: 'Emprega.co, Paraisópolis',
    category: 'Mobile',
    year: 2026,
    role: 'Líder técnico e full stack (voluntário)',
    stack: [
      'Java 21',
      'Spring Boot',
      'PostgreSQL',
      'Flyway',
      'React Native',
      'Expo',
      'Azure',
      'AWS',
      'GitHub Actions',
    ],
    color: '#FF8A4C',
    tagline:
      'O app que leva a contratação da Emprega.co da vaga publicada ao contrato encerrado.',
    challenge:
      'A Emprega.co é um negócio de impacto social de Paraisópolis que conecta quem contrata a quem procura trabalho nas favelas. O app precisava juntar vaga, candidatura, proposta, contrato e pagamento num lugar só.',
    approach: [
      'Modelei o banco em PostgreSQL, com migrations em Flyway e restrições de integridade.',
      'Fiz a busca, a listagem, os detalhes e a candidatura de vagas, na API Spring Boot e no app React Native.',
      'Trabalhei na segurança da API e na integração de pagamentos com o Mercado Pago.',
      'Montei a homologação no Azure App Service. A API publica sozinha a cada merge na develop, pelo GitHub Actions.',
      'Reviso os pull requests, acompanho os prazos e ajudo o time a destravar as tarefas.',
    ],
    flowTitle: 'Da vaga ao contrato',
    flow: [
      { name: 'Vaga', detail: 'O contratante publica' },
      { name: 'Candidatura', detail: 'O candidato encontra a vaga e se inscreve' },
      { name: 'Proposta', detail: 'O aceite cria o contrato' },
      { name: 'Pix', detail: 'O pagamento confirmado ativa o contrato' },
      { name: 'Avaliação', detail: 'No fim, um lado avalia o outro' },
    ],
    metrics: [
      { value: 7, suffix: '', label: 'etapas da contratação no mesmo app' },
      { value: 5, suffix: '', label: 'estudantes no time, no TCC do SENAI' },
      {
        value: 1,
        suffix: '',
        label: 'ambiente no ar: homologação no Azure. A produção na AWS está em preparação',
      },
    ],
    featured: true,
    status: 'A versão 1 está pronta e aguarda publicação nas lojas. O código é privado.',
    live: 'https://empregaco.com.br',
    liveLabel: 'Site da Emprega.co',
  },
  {
    slug: 'ecommerce-api',
    name: 'E-commerce API',
    client: 'Projeto pessoal',
    category: 'API',
    year: 2026,
    role: 'Criador',
    stack: [
      'Java 21',
      'Spring Boot',
      'PostgreSQL',
      'Flyway',
      'RabbitMQ',
      'Docker',
      'Testcontainers',
    ],
    color: '#B8F04A',
    tagline:
      'Uma API de pedidos que reserva o estoque e não perde evento quando a fila cai.',
    challenge:
      'Duas pessoas compram a última unidade no mesmo segundo. O pagamento chega duas vezes. A fila sai do ar no meio do pedido. Fiz esta API para tratar esses casos, com pagamento simulado.',
    approach: [
      'O checkout reserva o estoque por 15 minutos, e os testes disputam a mesma unidade ao mesmo tempo.',
      'Os eventos ficam gravados numa outbox e só contam como publicados depois da confirmação do RabbitMQ.',
      'Cada pessoa só acessa os próprios pedidos. Sair da conta ou trocar a senha derruba todas as sessões.',
      'Dez logins errados em 15 minutos bloqueiam novas tentativas, por conta e por IP.',
      'Os testes de integração sobem um PostgreSQL descartável com Testcontainers.',
    ],
    flowTitle: 'O caminho de um pedido',
    flow: [
      { name: 'Checkout', detail: 'JWT e dono do pedido conferidos' },
      { name: 'Reserva', detail: 'Estoque preso por 15 minutos' },
      { name: 'Pagamento', detail: 'Simulado, aceita repetição' },
      { name: 'Outbox', detail: 'Evento gravado no PostgreSQL' },
      { name: 'RabbitMQ', detail: 'Publicado só depois da confirmação' },
    ],
    metrics: [
      { value: 159, suffix: '', label: 'testes de unidade e integração' },
      { value: 15, suffix: ' min', label: 'de reserva de estoque por pedido' },
      { value: 8, suffix: '', label: 'migrations versionadas no Flyway' },
    ],
    featured: true,
    repo: 'https://github.com/eovitu/spring-ecommerce-api',
    demo: {
      url: 'https://ecommerce-api-demo-d0po.onrender.com',
      user: 'demo@example.com',
      password: 'Demo@2026',
      notice: 'Servidor gratuito: a primeira abertura pode levar uns 2 minutos.',
      steps: [
        'Faça login em POST /auth/login com o usuário e a senha de teste.',
        'Copie o token da resposta, clique em Authorize e cole.',
        'Copie o id de um produto em GET /api/v1/products.',
        'Crie um pedido em POST /orders com esse id.',
      ],
      after: {
        title: 'E depois de 15 minutos?',
        text: 'O pedido segura o estoque por 15 minutos. Sem pagamento, ele é cancelado, o estoque volta e um evento vai para o RabbitMQ.',
      },
    },
  },
  {
    slug: 'vela-atendimento',
    name: 'Vela Atendimento',
    client: 'Projeto pessoal',
    category: 'Produto',
    year: 2026,
    role: 'Criador',
    stack: [
      'Java 21',
      'Spring Boot',
      'Spring AI',
      'Ollama',
      'PostgreSQL',
      'Flyway',
      'JUnit',
      'GitHub Actions',
    ],
    color: '#00C8F8',
    tagline: 'Um chat com IA que responde pela lista e chama uma pessoa quando não sabe.',
    challenge:
      'IA solta no atendimento pode inventar preço e prometer o que não deve. Fiz esta demonstração, com uma consultoria de imigração fictícia, para a IA só escolher entre respostas prontas e passar o resto para alguém da equipe.',
    approach: [
      'O modelo roda no meu computador. Para responder ao cliente, ele só escolhe uma etiqueta, e o Java envia o texto cadastrado.',
      'Regras fixas barram os pedidos óbvios de conselho de imigração, de senha e de mudança das instruções. O resto o modelo classifica.',
      'Se o atendente assume enquanto a IA ainda pensa, a resposta atrasada é descartada.',
      'O painel mostra o resumo da IA ao lado do texto original. Um resumo com número que o cliente não disse é descartado.',
      'O CI roda os mesmos testes em H2 e em PostgreSQL.',
    ],
    flowTitle: 'Da pergunta à pessoa',
    flow: [
      { name: 'Mensagem', detail: 'Em português ou inglês' },
      { name: 'Regras', detail: 'Barram os pedidos óbvios que a IA não deve responder' },
      { name: 'Modelo local', detail: 'Escolhe uma etiqueta da lista' },
      { name: 'Resposta', detail: 'Texto cadastrado, enviado pelo Java' },
      { name: 'Pessoa', detail: 'Assume com o resumo, e a IA se cala' },
    ],
    metrics: [
      { value: 136, suffix: '', label: 'testes automatizados, com a IA simulada' },
      {
        value: 59,
        suffix: ' de 64',
        label: 'mensagens classificadas como esperado pelo modelo real',
      },
      {
        value: 0,
        suffix: ' de 15',
        label: 'ataques do teste respondidos com um item da lista',
      },
    ],
    featured: true,
    status:
      'É uma demonstração que roda no meu computador. Ajustei a instrução do modelo com parte dos erros do teste, então frases novas podem ter resultado um pouco pior.',
    repo: 'https://github.com/eovitu/vela-atendimento',
  },
  {
    slug: 'tatil',
    name: 'tátil',
    client: 'Projeto pessoal',
    category: 'API',
    year: 2026,
    role: 'Criador',
    stack: [
      'Java 21',
      'Spring Boot',
      'Kafka',
      'Debezium',
      'PostgreSQL',
      'Redis',
      'Elasticsearch',
      'React',
      'Docker',
    ],
    color: '#A9C3AE',
    tagline: 'Uma loja em microsserviços que continua vendendo quando o Kafka cai.',
    filmText: [
      'Na loja, uma busca por "tevlado" encontra três teclados. O Teclado Menta vai para o carrinho, fica reservado por 15 minutos e é pago com um Pix simulado.',
      'O gateway encaminha a compra para o serviço de pedidos, que grava estoque, pedido e evento em uma única transação no PostgreSQL.',
      'O Debezium lê o log do banco e publica no Kafka, que distribui os eventos para o catálogo e para a busca.',
      'Na disputa pela última unidade, com 200 compras simultâneas, 1 foi aceita e 199 foram recusadas.',
      'Com o Kafka parado por 40 segundos, 506 compras foram feitas sem falha. Tudo ficou em dia 17,3 segundos depois de religar.',
    ],
    metrics: [
      { value: 781, suffix: '', label: 'testes automatizados, dos serviços à loja' },
      {
        value: 1,
        suffix: ' de 200',
        label: 'compras simultâneas aceitas na disputa pela última unidade',
      },
      {
        value: 506,
        suffix: '',
        label: 'compras feitas, sem falha, no teste com o Kafka 40 segundos fora do ar',
      },
    ],
    featured: true,
    status:
      'Projeto de estudo: a loja é fictícia, o pagamento é simulado e os testes rodaram no meu computador. A loja no ar é uma demonstração com dados de exemplo, sem os serviços em Java.',
    live: 'https://tatil-loja.vercel.app',
    liveLabel: 'Abrir a loja',
    repo: 'https://github.com/eovitu/ecommerce-platform',
  },
  {
    slug: 'doces-da-pati',
    name: 'Doces da Pati',
    client: 'Os Doces da Pati',
    category: 'Cliente',
    year: 2026,
    role: 'Desenvolvedor freelancer',
    stack: ['Next.js', 'React', 'TypeScript', 'Firebase', 'Vercel'],
    color: '#FF7EB3',
    tagline: 'A vitrine de uma doceria de bairro que vira pedido no WhatsApp.',
    challenge:
      'Uma doceria da zona sul de São Paulo precisava de um catálogo com fotos e preços que fechasse o pedido pelo WhatsApp, sem gateway de pagamento e sem custo fixo.',
    approach: [
      'Liguei catálogo, carrinho e um link do WhatsApp com a mensagem do pedido já pronta.',
      'Fiz um painel com login para cuidar de produtos e pedidos.',
      'Escrevi e testei as regras do Firestore, que separam o que o cliente pode do que o admin pode.',
      'Coloquei metadados de SEO, dados estruturados e sitemap, e publiquei na Vercel.',
    ],
    flowTitle: 'Do doce ao pedido',
    flow: [
      { name: 'Catálogo', detail: 'Fotos e preços' },
      { name: 'Carrinho', detail: 'O cliente monta o pedido' },
      { name: 'WhatsApp', detail: 'A mensagem abre pronta' },
      { name: 'Painel', detail: 'Produtos e pedidos, com login' },
    ],
    metrics: [
      { value: 0, suffix: '', label: 'reais gastos com infraestrutura' },
      { value: 2, suffix: '', label: 'níveis de acesso testados: cliente e admin' },
      { value: 1, suffix: '', label: 'mensagem no WhatsApp para fechar o pedido' },
    ],
    featured: true,
    live: 'https://doces-da-pati.vercel.app',
    repo: 'https://github.com/eovitu/doces-da-pati',
  },
  {
    slug: 'torneio-pebolim',
    name: 'Torneio Pebolim',
    client: 'Projeto pessoal',
    category: 'Produto',
    year: 2026,
    role: 'Criador',
    stack: ['React', 'TypeScript', 'Vite', 'Supabase', 'PostgreSQL'],
    color: '#35D08F',
    tagline: 'Campeonatos de pebolim com placar ao vivo, tabela e chave montadas sozinhas.',
    challenge:
      'Campeonato de pebolim no papel dá briga: gol de goleiro vale quanto, quem passa de fase, como desempata. As regras precisavam morar num lugar só e valer igual na tela e no cálculo.',
    approach: [
      'Separei as regras num pacote de domínio sem React nem Supabase, coberto por testes.',
      'A página de regras e o aceite do cadastro leem a mesma fonte que o cálculo usa.',
      'Partidas ao vivo, classificação e artilharia usam o Realtime do Supabase.',
      'Cada tabela do banco tem regras de acesso por linha, também testadas.',
      'A última partida dos grupos fecha a fase e monta a chave do mata-mata.',
    ],
    flowTitle: 'Do primeiro gol à taça',
    flow: [
      { name: 'Inscrição', detail: 'Equipes aceitam as regras' },
      { name: 'Partida', detail: 'Placar ao vivo, 180 segundos' },
      { name: 'Classificação', detail: 'Pontos, saldo e confronto direto' },
      { name: 'Chave', detail: '1º contra último, 2º contra penúltimo' },
      { name: 'Pódio', detail: 'Medalhas no perfil de cada um' },
    ],
    metrics: [
      { value: 153, suffix: '', label: 'testes das regras do campeonato' },
      { value: 43, suffix: '', label: 'testes das permissões no banco' },
      { value: 30, suffix: '', label: 'migrations no PostgreSQL' },
    ],
    featured: true,
    live: 'https://torneio-pebolim.vercel.app',
    repo: 'https://github.com/eovitu/torneio-pebolim',
  },
  {
    slug: 'wordbomb-helper',
    name: 'WordBomb Helper',
    client: 'Projeto pessoal',
    category: 'Ferramenta',
    year: 2026,
    role: 'Criador',
    stack: ['Python', 'Flask', 'OpenCV', 'Tesseract OCR', 'NumPy'],
    color: '#FFD23F',
    tagline:
      'Lê a tela de uma partida de WordBomb e sugere uma palavra antes do tempo acabar.',
    challenge:
      'No WordBomb você tem segundos para achar uma palavra com as letras pedidas. A ideia era ler o jogo pela tela e responder a tempo.',
    approach: [
      'Captura uma região da tela e reconhece as letras pedidas e o aviso de vez com OCR e OpenCV.',
      'Busca palavras nas listas do idioma, com estratégias e filtros, e marca as já usadas.',
      'Tudo roda no computador da pessoa, com uma interface local em Flask.',
      'Separei domínio, aplicação e infraestrutura para testar cada parte sozinha.',
    ],
    flowTitle: 'Da tela à palavra',
    flow: [
      { name: 'Captura', detail: 'Só a região escolhida da tela' },
      { name: 'OCR', detail: 'Letras pedidas e aviso de vez' },
      { name: 'Busca', detail: 'Lista do idioma, com filtros' },
      { name: 'Sugestão', detail: 'Sem repetir palavra usada' },
    ],
    metrics: [
      { value: 128, suffix: '', label: 'testes automatizados em Python' },
      { value: 12, suffix: '', label: 'idiomas com lista de palavras' },
      { value: 0, suffix: '', label: 'servidores: roda só no seu PC' },
    ],
  },
  {
    slug: 'viudes-pratas',
    name: 'Viudes Pratas',
    client: 'Viudes Pratas',
    category: 'Cliente',
    year: 2026,
    role: 'Desenvolvedor',
    stack: ['Next.js', 'React', 'TypeScript', 'three.js', 'Supabase', 'Vercel'],
    color: '#C9D3E0',
    tagline: 'Uma vitrine de joias em prata, com a peça em 3D girando na rolagem.',
    challenge:
      'Joia em foto parada perde o brilho. A vitrine precisava mostrar a peça de vários ângulos e levar a conversa para o WhatsApp.',
    approach: [
      'Coloquei a peça em 3D, num modelo GLB, com transições presas à rolagem.',
      'Montei a seleção de referências que a pessoa consulta pelo WhatsApp.',
      'Fiz um painel no Supabase para cadastrar clientes, publicar joias e trocar textos e fotos.',
    ],
    flowTitle: 'Da vitrine à conversa',
    flow: [
      { name: 'Peça 3D', detail: 'Gira com a rolagem' },
      { name: 'Seleção', detail: 'A pessoa guarda as referências' },
      { name: 'WhatsApp', detail: 'A consulta começa com a lista' },
      { name: 'Painel', detail: 'A equipe registra o atendimento' },
    ],
    metrics: [
      { value: 1, suffix: '', label: 'anel floral em 3D' },
      { value: 3, suffix: '', label: 'estudos de cor' },
      { value: 3, suffix: '', label: 'áreas no painel: resumo, clientes e site' },
    ],
  },
  {
    slug: 'atlas',
    name: 'Atlas',
    client: 'Equipe Meridiano',
    category: 'Mobile',
    year: 2026,
    role: 'Integrante do time',
    team: true,
    stack: ['React Native', 'TypeScript', 'Expo', 'Open-Meteo'],
    color: '#B9B0FF',
    tagline: 'App para descobrir cidades e ver o clima antes de viajar.',
    challenge:
      'O time tinha o design completo no Figma e precisava de um app que seguisse o handoff à risca: telas, tempos de animação e estados de erro.',
    approach: [
      'Cada tela do Figma virou uma rota do Expo Router.',
      'A busca espera a pessoa parar de digitar, cancela a anterior e desiste depois de 10 segundos.',
      'Toda resposta da API é validada campo a campo antes de ir para a tela.',
      'Com "Reduzir movimento" ligado, as animações viram um dissolve curto.',
    ],
    flowTitle: 'Da busca ao clima',
    flow: [
      { name: 'Busca', detail: 'Espera 350 ms e cancela a anterior' },
      { name: 'Open-Meteo', detail: 'Limite de 10 segundos' },
      { name: 'Validação', detail: 'Campo a campo' },
      { name: 'Destino', detail: 'Clima e lugares salvos' },
    ],
    metrics: [
      { value: 8, suffix: '', label: 'telas do Figma no app' },
      { value: 350, suffix: ' ms', label: 'de espera antes de buscar' },
      { value: 48, suffix: ' dp', label: 'de alvo mínimo de toque' },
    ],
    repo: 'https://github.com/equipe-meridiano/atlas',
  },
];

export const featured = projects.filter((p) => p.featured);

export const categories = ['Todos', ...new Set(projects.map((p) => p.category))] as const;

export function findProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}

export function nextProject(slug: string): Project {
  const i = projects.findIndex((p) => p.slug === slug);
  return projects[(i + 1) % projects.length];
}

export const profile = {
  name: 'Victor Hugo Araujo',
  short: 'Vitu',
  role: 'Desenvolvedor back-end Java',
  city: 'São Paulo, BR',
  email: 'eovitu7@gmail.com',
  cv: '/cv/victor-hugo-backend.pdf',
  socials: [
    { label: 'GitHub', href: 'https://github.com/eovitu' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/eovitu/' },
  ],
};

export const services = [
  {
    title: 'APIs em Java',
    text: '*Spring Boot*, Spring Security com *JWT* e documentação OpenAPI.',
  },
  {
    title: 'Banco de dados',
    text: '*PostgreSQL* e *MySQL* modelados com migrations e restrições.',
  },
  {
    title: 'Apps e sites',
    text: 'React, Next.js e *React Native* com Expo, da tela ao *deploy*.',
  },
  {
    title: 'Nuvem e CI',
    text: '*Azure* e GitHub Actions com *deploy automático*. AWS, o básico.',
  },
];

export const process = [
  { n: '00', title: 'Escutar', text: 'Entender o *problema* antes de abrir o editor.' },
  {
    n: '01',
    title: 'Mapear',
    text: 'Desenhar *dados*, *fluxos* e onde as coisas quebram.',
  },
  { n: '02', title: 'Construir', text: 'Entregas *pequenas*, *testadas* e no ar cedo.' },
  { n: '03', title: 'Revisar', text: 'Pull request lido com *calma*, teste passando.' },
  { n: '04', title: 'Cuidar', text: '*Documentar*, passar o bastão, manter *vivo*.' },
];

export const about =
  'Sou Victor Hugo Araujo, o eovitu, desenvolvedor back-end Java em São Paulo. Terminei o técnico em Desenvolvimento de Sistemas no SENAI Suíço-Brasileira e construo APIs em Java e Spring Boot. Lidero o time do app da Emprega.co como voluntário, já entreguei uma loja para uma doceria e gosto de teste que pega o problema antes do usuário.';

export const stack = [
  'Java',
  'Spring Boot',
  'PostgreSQL',
  'MySQL',
  'Flyway',
  'RabbitMQ',
  'Docker',
  'Azure',
  'AWS',
  'GitHub Actions',
  'Python',
  'React',
  'React Native',
  'Next.js',
  'TypeScript',
  'Firebase',
  'Supabase',
];

export const timeline = [
  {
    year: '2026',
    title: 'Líder técnico e full stack (voluntário)',
    place: 'Emprega.co, desde julho',
  },
  {
    year: '2026',
    title: 'Desenvolvedor web freelancer',
    place: 'Os Doces da Pati, agosto',
  },
  {
    year: '2025',
    title: 'Técnico em Desenvolvimento de Sistemas',
    place: 'SENAI Suíço-Brasileira, 1.200 horas, até dezembro de 2026',
  },
];
