// Projetos reais. Números saem dos READMEs e do LinkedIn; não invente métrica.

export type CoverVariant = 'rings' | 'grid' | 'bars' | 'orbit' | 'wave' | 'stack';

export interface Metric {
  value: number;
  suffix: string;
  label: string;
}

export interface Project {
  slug: string;
  name: string;
  client: string;
  category: 'Produto' | 'Cliente' | 'Mobile' | 'Ferramenta';
  year: number;
  role: string;
  stack: string[];
  color: string;
  ink: string;
  variant: CoverVariant;
  tagline: string;
  challenge: string;
  approach: string[];
  metrics: Metric[];
  /** Site no ar, quando existe. */
  live?: string;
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
    role: 'Tech lead e full stack (voluntário)',
    stack: ['Java 21', 'Spring Boot', 'PostgreSQL', 'Flyway', 'React Native', 'Expo', 'Azure', 'GitHub Actions'],
    color: '#EDEDEB',
    ink: '#0B0B0B',
    variant: 'stack',
    tagline: 'Um app que leva a contratação das favelas do anúncio da vaga ao contrato pago.',
    challenge:
      'A Emprega.co conecta empresas a candidatos de Paraisópolis, mas a operação toda dependia de planilha e conversa. O app precisava cobrir vaga, candidatura, proposta, contrato e pagamento num lugar só.',
    approach: [
      'Modelei o banco em PostgreSQL com migrations em Flyway e restrições de integridade.',
      'Implementei busca, listagem e candidatura de vagas na API Spring Boot e no app React Native.',
      'Integrei o pagamento da taxa de colocação via Pix com a API do Mercado Pago.',
      'Montei a homologação no Azure App Service e o CI no GitHub Actions, com deploy automático da API.',
      'Reviso os pull requests do time e acompanho prazos e travas de cada pessoa.',
    ],
    metrics: [
      { value: 7, suffix: '', label: 'etapas da contratação num app só' },
      { value: 3, suffix: '', label: 'tipos de usuário: candidato, contratante e ONG' },
      { value: 2, suffix: '', label: 'repositórios que eu coordeno: app e API' },
    ],
    repo: 'https://github.com/emprega-co',
  },
  {
    slug: 'doces-da-pati',
    name: 'Doces da Pati',
    client: 'Os Doces da Pati',
    category: 'Cliente',
    year: 2026,
    role: 'Desenvolvedor freelancer',
    stack: ['Next.js', 'React', 'TypeScript', 'Firebase', 'Vercel'],
    color: '#1C1C1C',
    ink: '#EDEDEB',
    variant: 'orbit',
    tagline: 'A vitrine de uma doceria de bairro que vira pedido no WhatsApp.',
    challenge:
      'Uma doceria da zona sul de São Paulo vendia só pela rede social. Ela precisava de um catálogo com fotos e preços que fechasse o pedido sem loja online, sem gateway e sem custo fixo.',
    approach: [
      'Liguei catálogo, carrinho e um link do WhatsApp com a mensagem do pedido já pronta.',
      'Fiz um painel com login para a dona cuidar de produtos e pedidos.',
      'Escrevi e testei as regras do Firestore separando o que o cliente pode do que o admin pode.',
      'Coloquei metadados de SEO, dados estruturados e sitemap, e publiquei na Vercel.',
    ],
    metrics: [
      { value: 0, suffix: '', label: 'reais por mês de infraestrutura' },
      { value: 4, suffix: '', label: 'checagens antes de integrar: teste, lint, build e tipos' },
      { value: 1, suffix: '', label: 'mensagem no WhatsApp para fechar o pedido' },
    ],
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
    color: '#D4D4D1',
    ink: '#0B0B0B',
    variant: 'grid',
    tagline: 'Campeonatos de pebolim com placar ao vivo, tabela e chave montadas sozinhas.',
    challenge:
      'Organizar um campeonato de pebolim no papel dá briga: gol de goleiro vale quanto, quem passa de fase, como desempata. As regras precisavam morar num lugar só e valer igual na tela e no cálculo.',
    approach: [
      'Separei as regras num pacote de domínio sem React nem Supabase, coberto por testes.',
      'A página de regras e o aceite do cadastro leem a mesma fonte que o cálculo usa.',
      'Partidas ao vivo, classificação e artilharia usam o Realtime do Supabase.',
      'O fim da fase de grupos fecha sozinho e monta a chave do mata-mata.',
    ],
    metrics: [
      { value: 180, suffix: 's', label: 'por partida, ou meta de gols' },
      { value: 2, suffix: '', label: 'pontos num gol de goleiro' },
      { value: 3, suffix: '', label: 'jogos no máximo na grande final' },
    ],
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
    color: '#2A2A2A',
    ink: '#EDEDEB',
    variant: 'bars',
    tagline: 'Lê a tela de uma partida de WordBomb e sugere uma palavra antes do tempo acabar.',
    challenge:
      'No WordBomb você tem segundos para achar uma palavra com as letras pedidas. A ideia era ler o jogo pela tela, sem mexer nele, e responder rápido o bastante para servir.',
    approach: [
      'Captura uma região da tela e reconhece o prompt e o aviso de vez com OCR e OpenCV.',
      'Busca palavras nas listas do idioma, com estratégias e filtros, e marca as já usadas.',
      'Tudo roda no computador da pessoa, com uma interface local em Flask.',
      'Separei domínio, aplicação e infraestrutura para testar cada parte sozinha.',
    ],
    metrics: [
      { value: 349, suffix: '', label: 'testes automatizados' },
      { value: 12, suffix: '', label: 'idiomas de listas de palavras' },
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
    stack: ['Next.js', 'React', 'TypeScript', 'three.js', 'Vercel'],
    color: '#BDBDB9',
    ink: '#0B0B0B',
    variant: 'rings',
    tagline: 'Uma vitrine editorial de joias em prata, com a peça em 3D girando na rolagem.',
    challenge:
      'Joia em foto parada perde o brilho. A vitrine precisava mostrar a peça de vários ângulos e levar a conversa para o WhatsApp, sem virar loja.',
    approach: [
      'Coloquei a peça em 3D, num modelo GLB, com transições presas à rolagem.',
      'Montei a seleção de referências que a pessoa consulta pelo WhatsApp.',
      'Documentei arquitetura, decisões de design e publicação na Vercel.',
    ],
    metrics: [
      { value: 1, suffix: '', label: 'anel floral modelado em 3D' },
      { value: 3, suffix: '', label: 'estudos de cor' },
      { value: 0, suffix: '', label: 'variáveis de ambiente para rodar' },
    ],
  },
  {
    slug: 'atlas',
    name: 'Atlas',
    client: 'Equipe Meridiano',
    category: 'Mobile',
    year: 2026,
    role: 'Desenvolvedor',
    stack: ['React Native', 'TypeScript', 'Expo', 'Open-Meteo'],
    color: '#111111',
    ink: '#EDEDEB',
    variant: 'wave',
    tagline: 'App para descobrir cidades e ver o clima antes de viajar.',
    challenge:
      'O time tinha o design completo no Figma e precisava de um app que seguisse o handoff à risca: telas, tempos de animação e estados de erro.',
    approach: [
      'Cada tela do Figma virou uma rota do Expo Router.',
      'A busca espera a pessoa parar de digitar, cancela a anterior e desiste depois de 10 segundos.',
      'Toda resposta da API é validada campo a campo antes de ir para a tela.',
      'Com "Reduzir movimento" ligado, as animações viram um dissolve curto.',
    ],
    metrics: [
      { value: 8, suffix: '', label: 'telas do Figma no app' },
      { value: 350, suffix: 'ms', label: 'de espera antes de buscar' },
      { value: 48, suffix: 'dp', label: 'de alvo mínimo de toque' },
    ],
    repo: 'https://github.com/equipe-meridiano/atlas',
  },
];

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
  role: 'Desenvolvedor back-end',
  city: 'São Paulo, BR',
  email: 'eovitu7@gmail.com',
  socials: [
    { label: 'GitHub', href: 'https://github.com/eovitu' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/eovitu/' },
  ],
};

export const services = [
  { title: 'APIs em Java', text: '*Spring Boot*, Spring Security com *JWT* e documentação OpenAPI.' },
  { title: 'Banco de dados', text: '*PostgreSQL* e *MySQL* modelados com migrations e restrições.' },
  { title: 'Apps e sites', text: 'React, Next.js e *React Native* com Expo, do layout ao *deploy*.' },
  { title: 'Nuvem e CI', text: '*Azure*, *AWS* e GitHub Actions com *deploy automático*.' },
];

export const process = [
  { n: '00', title: 'Escutar', text: 'Entender o *problema* antes de abrir o editor.' },
  { n: '01', title: 'Mapear', text: 'Desenhar *dados*, *fluxos* e onde as coisas quebram.' },
  { n: '02', title: 'Construir', text: 'Entregas *pequenas*, *testadas* e no ar cedo.' },
  { n: '03', title: 'Revisar', text: 'Pull request lido com *calma*, teste passando.' },
  { n: '04', title: 'Cuidar', text: '*Documentar*, passar o bastão, manter *vivo*.' },
];

export const timeline = [
  { year: '2026', title: 'Tech lead e full stack (voluntário)', place: 'Emprega.co' },
  { year: '2026', title: 'Desenvolvedor web freelancer', place: 'Os Doces da Pati' },
  { year: '2025', title: 'Técnico em Desenvolvimento de Sistemas', place: 'SENAI Suíço-Brasileira' },
];
