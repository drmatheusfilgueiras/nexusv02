import type {
  CollectionItem,
  NpcDefinition,
  OperatingMode,
  RoomId,
  UserProfileState,
} from '../types/nexus';

export const DEFAULT_USER_PROFILE: UserProfileState = {
  avatarName: 'Matheus',
  avatarMotto: 'Where ideas, people and purpose connect.',
  avatarConfig: {
    skin: '#EBA878',
    hairStyle: 'parted',
    hairColor: '#261D19',
    outfitStyle: 'casual',
    outfitColor: '#262221',
    pantsColor: '#D4B895',
    accessory: 'glasses',
  },
  activeRoomId: 'forum',
  operatingMode: 'cotidiano',
  secretUnlocked: false,
  npcsEnabled: true,
  lightsMap: {
    forum: true,
    lab: true,
    academy: true,
    studio: true,
    living: true,
    garden: true,
    observatory: true,
    secret: true,
  },
};

export interface OperatingModeInfo {
  id: OperatingMode;
  label: string;
  shortDesc: string;
  highlightRooms: RoomId[];
  ambientTint: string;
  ambientAlpha: number;
  lampGlowMultiplier: number;
  skyTop: string;
  skyBottom: string;
  showStars: boolean;
}

export const OPERATING_MODES: Record<OperatingMode, OperatingModeInfo> = {
  cotidiano: {
    id: 'cotidiano',
    label: 'Cotidiano',
    shortDesc: 'Circulação natural, conversas e exploração livre pelo campus.',
    highlightRooms: ['forum', 'lab', 'academy', 'studio', 'garden'],
    ambientTint: 'rgba(255, 248, 232, 0.04)',
    ambientAlpha: 0.04,
    lampGlowMultiplier: 0.45,
    skyTop: '#6C8EAD',
    skyBottom: '#D6E2E8',
    showStars: false,
  },
  concentracao: {
    id: 'concentracao',
    label: 'Concentração',
    shortDesc: 'Ritmo calmo para pesquisa, estudo profundo e prototipagem.',
    highlightRooms: ['lab', 'academy', 'studio'],
    ambientTint: 'rgba(109, 134, 163, 0.14)',
    ambientAlpha: 0.14,
    lampGlowMultiplier: 0.75,
    skyTop: '#516982',
    skyBottom: '#BAC8D4',
    showStars: false,
  },
  evento: {
    id: 'evento',
    label: 'Evento',
    shortDesc: 'Recepção festiva, apresentações coletivas e visitantes extras.',
    highlightRooms: ['forum', 'academy', 'garden'],
    ambientTint: 'rgba(217, 155, 82, 0.10)',
    ambientAlpha: 0.10,
    lampGlowMultiplier: 0.9,
    skyTop: '#C97B56',
    skyBottom: '#F2C58F',
    showStars: false,
  },
  noturno: {
    id: 'noturno',
    label: 'Noturno',
    shortDesc: 'Iluminação intimista, luminárias quentes e céu estrelado.',
    highlightRooms: ['forum', 'living', 'garden', 'observatory'],
    ambientTint: 'rgba(15, 23, 32, 0.44)',
    ambientAlpha: 0.44,
    lampGlowMultiplier: 1.45,
    skyTop: '#131D2B',
    skyBottom: '#293B52',
    showStars: true,
  },
  privativo: {
    id: 'privativo',
    label: 'Privativo',
    shortDesc: 'Campus reservado para descanso, Living e Jardim MM.',
    highlightRooms: ['living', 'garden', 'observatory'],
    ambientTint: 'rgba(68, 45, 32, 0.22)',
    ambientAlpha: 0.22,
    lampGlowMultiplier: 1.15,
    skyTop: '#3C4663',
    skyBottom: '#C9967B',
    showStars: true,
  },
};

export const MODE_ORDER: OperatingMode[] = [
  'cotidiano',
  'concentracao',
  'evento',
  'noturno',
  'privativo',
];

export const DEFAULT_COLLECTIONS: CollectionItem[] = [
  // ORIGO Lab
  {
    id: 'origo_1',
    collectionType: 'origo',
    title: 'Arcada Anatômica 3D — Série ORIGO',
    subtitle: 'Anatomia & Modelagem Digital',
    description:
      'Modelo anatômico de alta definição desenvolvido para estudo visual em dentística e ensino interativo.',
    tag: 'Anatomia',
    dateLabel: '2026',
    featured: true,
  },
  {
    id: 'origo_2',
    collectionType: 'origo',
    title: 'Protocolo de Impressão em Resina Biocompatível',
    subtitle: 'Maker Space · Ensaio de Precisão',
    description:
      'Comparativo de camadas de 50µm e pós-cura UV para protótipos de prótese e guias experimentais.',
    tag: 'Impressão 3D',
    dateLabel: '2025',
    featured: true,
  },
  {
    id: 'origo_3',
    collectionType: 'origo',
    title: 'Vitrine de Dentística Restauradora',
    subtitle: 'Acervo Didático Modular',
    description:
      'Sequência progressiva de preparos e restaurações em modelos físicos e digitais compartilháveis.',
    tag: 'Dentística',
    dateLabel: '2025',
    featured: false,
  },
  {
    id: 'origo_4',
    collectionType: 'origo',
    title: 'Estudo de Prótese Digital Integrada',
    subtitle: 'Research Lab · Ciência de Materiais',
    description:
      'Fluxo digital completo do escaneamento intraoral à validação geométrica da peça final.',
    tag: 'Prótese',
    dateLabel: '2026',
    featured: false,
  },

  // Parede da Trajetória
  {
    id: 'traj_1',
    collectionType: 'trajectory',
    title: 'Graduação em Odontologia',
    subtitle: 'Base clínica e despertar científico',
    description:
      'Formação inicial unindo prática clínica cuidadosa, estética funcional e interesse precoce por tecnologia aplicada.',
    tag: 'Formação',
    dateLabel: 'Marco 01',
    featured: true,
  },
  {
    id: 'traj_2',
    collectionType: 'trajectory',
    title: 'Mestrado na UFF',
    subtitle: 'Universidade Federal Fluminense',
    description:
      'Pesquisa aplicada, ciência de materiais e construção da dissertação integrando odontologia digital e prototipagem.',
    tag: 'Mestrado UFF',
    dateLabel: 'Marco 02',
    featured: true,
  },
  {
    id: 'traj_3',
    collectionType: 'trajectory',
    title: 'Publicações & Congressos Científicos',
    subtitle: 'Compartilhamento de conhecimento',
    description:
      'Apresentação de trabalhos, painéis acadêmicos e diálogo com grupos de pesquisa em odontologia digital.',
    tag: 'Publicações',
    dateLabel: 'Marco 03',
    featured: false,
  },
  {
    id: 'traj_4',
    collectionType: 'trajectory',
    title: 'Docência, Mentoria & Projetos Futuros',
    subtitle: 'NEXUS Academy · Horizonte Aberto',
    description:
      'Espaço dedicado a aulas, workshops práticos, e-books educacionais e novas fronteiras criativas.',
    tag: 'Docência',
    dateLabel: 'Em curso',
    featured: true,
  },

  // Cápsula do Tempo (Living & Jardim MM)
  {
    id: 'cap_1',
    collectionType: 'capsule',
    title: 'Copos-de-Leite & Nosso Casamento',
    subtitle: 'Matheus & Marcio · Memória MM',
    description:
      'Os copos-de-leite e o monograma MM que atravessam o Living e o jardim reservado como lembrança da nossa celebração.',
    tag: 'Casamento',
    dateLabel: 'Sempre',
    featured: true,
  },
  {
    id: 'cap_2',
    collectionType: 'capsule',
    title: 'Fins de Semana na Região Serrana',
    subtitle: 'Montanhas, café passado e calma',
    description:
      'Inspiração direta para o terraço do NEXUS Garden: ar fresco, pôr do sol dourado e tempo sem pressa.',
    tag: 'Viagens',
    dateLabel: 'Região Serrana',
    featured: true,
  },
  {
    id: 'cap_3',
    collectionType: 'capsule',
    title: 'Primeiros Rascunhos do NEXUS',
    subtitle: 'Quando o campus ganhou forma',
    description:
      'A vontade de criar um lugar bonito que misturasse ciência, design, nostalgia isométrica e casa de verdade.',
    tag: 'Origem',
    dateLabel: '2026',
    featured: false,
  },

  // Painel de Eventos (Forum)
  {
    id: 'evt_1',
    collectionType: 'events',
    title: 'Café com Ciência',
    subtitle: 'NEXUS Forum · Praça da Árvore Central',
    description:
      'Conversa aberta tomando um espresso na cafeteria sobre novas ideias em pesquisa e tecnologia.',
    tag: 'Forum',
    dateLabel: 'Sexta · 17h',
    featured: true,
  },
  {
    id: 'evt_2',
    collectionType: 'events',
    title: 'Workshop de Odontologia Digital',
    subtitle: 'NEXUS Academy · Mini-Auditório',
    description:
      'Demonstração prática do fluxo digital de modelagem e impressão 3D com modelos da exposição ORIGO.',
    tag: 'Academy',
    dateLabel: 'Sábado · 10h',
    featured: true,
  },
  {
    id: 'evt_3',
    collectionType: 'events',
    title: 'Mostra Rotativa & Brainstorming',
    subtitle: 'NEXUS Studio · Idea Room e Showroom',
    description:
      'Sessão livre para testar interfaces, rascunhos editoriais e novos objetos para o campus.',
    tag: 'Studio',
    dateLabel: 'Quarta · 19h',
    featured: false,
  },
  {
    id: 'evt_4',
    collectionType: 'events',
    title: 'Noite de Jogos & Cinema ao Pôr do Sol',
    subtitle: 'NEXUS Garden & Living',
    description:
      'Encontro descontraído no terraço com luminárias acesas e sessão particular no Living.',
    tag: 'Garden / Living',
    dateLabel: 'Domingo · 18h30',
    featured: false,
  },

  // Planejamento Estratégico (Metas, Projetos, Semana)
  {
    id: 'plan_1',
    collectionType: 'events',
    title: 'Consolidar capítulos da dissertação & artigo ORIGO',
    subtitle: 'Biblioteca & Escritório',
    description:
      'Revisar metodologia de ensaios mecânicos, gráficos comparativos e referências bibliográficas.',
    tag: 'Meta',
    dateLabel: 'Trimestre atual',
    featured: false,
  },
  {
    id: 'plan_2',
    collectionType: 'events',
    title: 'Catálogo de modelos anatômicos 3D — Versão 2.0',
    subtitle: 'Laboratório & Fabricação',
    description:
      'Calibrar parâmetros de resina 50µm e publicar nova vitrine didática na Exposição ORIGO.',
    tag: 'Projeto',
    dateLabel: 'Em andamento',
    featured: false,
  },
  {
    id: 'plan_3',
    collectionType: 'events',
    title: 'Bloco de foco profundo (manhã) + leitura livre (noite)',
    subtitle: 'Ritmo Semanal NEXUS',
    description:
      'Alternar Modo Concentração no Escritório/Lab pela manhã e Modo Noturno na Sala de Convivência.',
    tag: 'Semana',
    dateLabel: 'Seg–Sex',
    featured: false,
  },
];

export const NPC_CAST: NpcDefinition[] = [
  {
    id: 'npc_marcio',
    name: 'Marcio',
    role: 'Anfitrião · Living & Garden',
    accentColor: '#A4755B',
    avatar: {
      skin: '#DFAF8C',
      hairStyle: 'parted',
      hairColor: '#3B2D24',
      outfitStyle: 'sweater',
      outfitColor: '#9C7A5B',
      pantsColor: '#343D3A',
      accessory: 'none',
    },
    homeRooms: ['living', 'garden', 'observatory', 'forum'],
    activeModes: ['cotidiano', 'evento', 'noturno', 'privativo'],
    linesByRoom: {
      living: [
        'Deixei um café passado na ilha da cozinha. Quer escolher um filme para hoje?',
        'Os copos-de-leite ficaram lindos com a luz quente da sala.',
        'Nada de trabalho aqui dentro — o Living é para respirar fundo.',
      ],
      garden: [
        'Olha essa vista das montanhas da Serra... o pôr do sol hoje está especial.',
        'Nosso Jardim MM está super tranquilo hoje.',
        'Vamos subir no Observatório depois que anoitecer?',
      ],
      observatory: [
        'O céu daqui de cima dá vontade de anotar mil sonhos novos.',
        'Já olhou pelo telescópio hoje?',
        'Ontem vi uma estrela atravessar o retículo antes de conseguir anotar a hora.',
      ],
      forum: [
        'A praça está super agradável hoje! Adoro a luz passando pela árvore central.',
      ],
    },
    replies: [
      'Hoje de manhã vi dois pássaros disputando o mesmo galho no jardim. Fiquei ali mais tempo do que planejava.',
      'Eu guardo ingressos antigos numa caixa de sapatos. Cada um me devolve a uma noite diferente.',
      'Quando a semana pesa, subo ao observatório. O silêncio lá em cima sempre reorganiza minhas ideias.',
      'A melhor parte de morar perto daqui é o cheiro do café chegando antes de eu entrar no Forum.',
    ],
  },
  {
    id: 'npc_clara',
    name: 'Dra. Clara',
    role: 'Pesquisadora · ORIGO Lab',
    accentColor: '#6D86A3',
    avatar: {
      skin: '#F1CBB0',
      hairStyle: 'bun',
      hairColor: '#563928',
      outfitStyle: 'labcoat',
      outfitColor: '#ECE9E1',
      pantsColor: '#485A6D',
      accessory: 'glasses',
    },
    homeRooms: ['lab', 'academy', 'forum'],
    activeModes: ['cotidiano', 'concentracao', 'evento'],
    linesByRoom: {
      lab: [
        'A impressora 3D está pronta para simular uma nova arcada do ORIGO!',
        'Clique na vitrine para atualizar os modelos da exposição.',
        'Testando a calibragem de resina no Maker Space.',
        'A amostra de hoje ganhou outra aparência sob o microscópio.',
      ],
      academy: [
        'A Parede da Trajetória ficou inspiradora — os marcos da UFF se destacam muito.',
        'Adoro explorar as estantes da biblioteca entre um ensaio e outro no laboratório.',
      ],
      forum: [
        'Pausa rápida para um espresso antes de voltar aos ensaios do Lab.',
      ],
    },
    replies: [
      'Uma amostra que parecia sem graça revelou uma textura linda na ampliação. Ainda penso nela.',
      'Ontem refiz a calibração três vezes. Na quarta, percebi que o problema era a luz da bancada.',
      'Eu costumava desenhar células nas margens do caderno da faculdade. Hoje faço isso no tablet.',
      'A peça que está na vitrine levou semanas de tentativas. Gosto de lembrar da versão imperfeita também.',
    ],
  },
  {
    id: 'npc_henrique',
    name: 'Prof. Henrique',
    role: 'Mentor · Academy',
    accentColor: '#566C85',
    avatar: {
      skin: '#C89270',
      hairStyle: 'short',
      hairColor: '#6B6E70',
      outfitStyle: 'blazer',
      outfitColor: '#4B5B6B',
      pantsColor: '#2A2F33',
      accessory: 'glasses',
    },
    homeRooms: ['academy', 'forum'],
    activeModes: ['cotidiano', 'concentracao', 'evento'],
    linesByRoom: {
      academy: [
        'O espaço de leitura está pronto para o próximo encontro de odontologia digital.',
        'Cada estante do campus reúne livros pensados para o ritmo daquele ambiente.',
        'Boa leitura na biblioteca! Sempre vale revisitar os fundamentos metodológicos.',
      ],
      forum: [
        'Adoro quando o Forum vira ponto de encontro para o Café com Ciência.',
      ],
    },
    replies: [
      'Ainda tenho anotações do meu primeiro seminário. Minha letra tremia mais que a voz.',
      'Um aluno me mostrou uma solução que eu nunca teria escolhido. Foi a melhor parte da aula.',
      'Na biblioteca, às vezes encontro um livro só pela posição na estante. Essas descobertas me acompanham.',
      'Estou preparando uma conversa sobre erros de pesquisa. Eles ensinam mais do que parece.',
    ],
  },
  {
    id: 'npc_sofia',
    name: 'Sofia',
    role: 'Designer · Studio',
    accentColor: '#7E6B94',
    avatar: {
      skin: '#A97352',
      hairStyle: 'curly',
      hairColor: '#241B17',
      outfitStyle: 'casual',
      outfitColor: '#7E6B94',
      pantsColor: '#303438',
      accessory: 'headphones',
    },
    homeRooms: ['studio', 'forum', 'garden'],
    activeModes: ['cotidiano', 'concentracao', 'evento', 'noturno'],
    linesByRoom: {
      studio: [
        'Experimenta ligar o Modo Construtor e rearranjar os puffs da Idea Room!',
        'O Showroom está com a paleta Marfim, Sálvia e Madeira impecável.',
        'Sem cobrança por aqui — o Studio é para brincar com ideias.',
        'O escaneamento do tablet deixou uma sombra linda ao lado do holograma.',
      ],
      forum: [
        'Essa arquitetura com madeira, vidro e plantas tem a cara do NEXUS.',
      ],
      garden: [
        'Melhor lugar do campus para desenhar ideias novas ao ar livre.',
      ],
    },
    replies: [
      'A luz do estúdio fica dourada no fim da tarde. Eu sempre deixo os rascunhos perto da janela.',
      'Troquei três vezes a textura daquela parede. A primeira tinha mais personalidade, mas brigava com a madeira.',
      'Gosto de guardar amostras de papel. Algumas ideias só aparecem quando tenho algo para tocar.',
      'Hoje quero testar uma projeção sobre a mesa digitalizadora. A sombra pode ser tão interessante quanto o modelo.',
    ],
  },
  {
    id: 'npc_tomas',
    name: 'Tomás',
    role: 'Barista · Cafeteria Forum',
    accentColor: '#9C7A5B',
    avatar: {
      skin: '#E0B494',
      hairStyle: 'wavy',
      hairColor: '#4B3221',
      outfitStyle: 'casual',
      outfitColor: '#6B8074',
      pantsColor: '#2B2B2B',
      accessory: 'badge',
    },
    homeRooms: ['forum'],
    activeModes: ['cotidiano', 'evento', 'noturno'],
    linesByRoom: {
      forum: [
        'Espresso recém-tirado na cafeteria! Só clicar no balcão ou nas mesas de café.',
        'Bem-vindo ao NEXUS Forum! O Totem de Entrada mostra o mapa completo do campus.',
        'No modo Evento a praça fica ainda mais animada!',
        'Hoje vi os peixes pulando no espelho d’água enquanto preparava o balcão.',
      ],
    },
    replies: [
      'Aprendi a fazer café com minha avó. Ela dizia que a primeira xícara era para acordar a casa.',
      'Hoje o grão está mais doce. Mudei um pouco a moagem e finalmente acertei o ponto.',
      'Conheço as pessoas pelo jeito de segurar a xícara. Algumas conversam, outras só respiram.',
      'Quando o Forum fica vazio, eu escuto a água da fonte e penso no cardápio de amanhã.',
    ],
  },
  {
    id: 'npc_leo',
    name: 'Léo',
    role: 'Maker & Dev · Tech Studio',
    accentColor: '#6B8074',
    avatar: {
      skin: '#F3CEB4',
      hairStyle: 'wavy',
      hairColor: '#2A231E',
      outfitStyle: 'sweater',
      outfitColor: '#3C5468',
      pantsColor: '#2A2E30',
      accessory: 'headphones',
    },
    homeRooms: ['studio', 'lab', 'secret'],
    activeModes: ['cotidiano', 'concentracao', 'evento', 'noturno'],
    linesByRoom: {
      studio: [
        'Testando uma nova interface no Tech Studio. Tudo fluindo em 60fps!',
        'O display já abre o conteúdo escolhido sem me mandar para outra tela de configuração.',
      ],
      lab: [
        'Digital Sandbox pronto! A impressora 3D acabou de completar mais uma camada.',
      ],
      secret: [
        'Você encontrou a Sala Secreta! O terminal experimental e a vitrola agora estão liberados no seu catálogo.',
      ],
    },
    replies: [
      'O protótipo de ontem falhou no último minuto. Descobri que a falha era mais interessante que a ideia inicial.',
      'Tenho uma caixa cheia de cabos que prometi organizar. Por algum motivo, sempre encontro o certo.',
      'À noite o estúdio parece outro lugar. O brilho do holograma fica refletido no vidro.',
      'Estou tentando fazer a interface responder ao toque como se tivesse peso. É um detalhe pequeno, mas muda tudo.',
    ],
  },
];

export const SKIN_TONES = ['#F5D4BC', '#EBA878', '#E6B999', '#D6A07B', '#B57B56', '#8B583B', '#5E3B27'];
export const HAIR_COLORS = ['#261D19', '#4A3425', '#7B5436', '#B6894D', '#8C4432', '#6C7378'];
export const OUTFIT_COLORS = [
  '#262221', // Preto Casual (Matheus)
  '#4F6358', // Sálvia
  '#6D86A3', // Azul NEXUS
  '#9C7A5B', // Madeira
  '#7E6B94', // Studio
  '#ECE9E1', // Jaleco / Marfim
  '#B86A54', // Terracota suave
];
export const PANTS_COLORS = ['#D4B895', '#2C343A', '#3D352E', '#485A6D', '#37423D', '#5E564D'];
