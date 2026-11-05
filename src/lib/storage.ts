import { AppState, StudyTask, StudyDayRecord, MonthModule } from '@/types';

export const SCHEMA_VERSION = 1;
export const STORAGE_KEY = 'organize_estudo_data_v1';

export const MONTH_MODULES: MonthModule[] = [
  {
    month: 1,
    title: 'Mês 1: JS Moderno & Estruturação',
    subtitle: 'Base sólida de JavaScript ES6+, assincronismo e manipulação DOM',
    weeks: 'Semanas 1 a 4',
    focus: 'JS ES6+ (map/filter/reduce), Promises, async/await, DOM e regras de agendamento.',
    milestone: 'Módulo de JS consolidado no caderno + fluxo de agendamento funcionando.',
  },
  {
    month: 2,
    title: 'Mês 2: TypeScript Profundo, Zod & Docker',
    subtitle: 'Tipagem robusta, validação, containers e CI/CD com GitHub Actions',
    weeks: 'Semanas 5 a 8',
    focus: 'Interfaces, Types, Generics (vs Java), Zod, Docker Compose Postgres e GitHub Actions CI/CD.',
    milestone: 'Validações Zod, código 100% tipado sem warnings e containers orquestrados.',
  },
  {
    month: 3,
    title: 'Mês 3: Next.js 15+ (App Router) & UI BarberPro',
    subtitle: 'Fullstack moderno, Server Actions, Caching e UI Dark/Gold',
    weeks: 'Semanas 9 a 12',
    focus: 'Server Components, Route Handlers, Caching, Tailwind CSS e portal do BarberPro.',
    milestone: 'BarberPro publicado e 100% funcional para o cliente Wesley.',
  },
  {
    month: 4,
    title: 'Mês 4: Backend Sólido (Spring Boot 3) & JPA',
    subtitle: 'Arquitetura REST corporativa, Flyway migrations e tratamento global',
    weeks: 'Semanas 13 a 16',
    focus: 'REST APIs limpas, Spring Data JPA, Flyway V1-V16, @ControllerAdvice e Swagger.',
    milestone: 'API REST robusta com Flyway e Swagger rodando em produção.',
  },
  {
    month: 5,
    title: 'Mês 5: Segurança, Multi-Tenancy & Abertura de Vagas',
    subtitle: 'Isolamento por tenant_id, Spring Security JWT e posicionamento no mercado',
    weeks: 'Semanas 17 a 20',
    focus: 'Spring Security + JWT, Hibernate Filter/AOP multi-tenant, LinkedIn ativo e 15-20 candidaturas.',
    milestone: 'SaaS Multi-Tenant isolado + LinkedIn gerando visualizações de recrutadores.',
  },
  {
    month: 6,
    title: 'Mês 6: Intensificação, Live Coding & Contratação',
    subtitle: 'Simulações técnicas, 30-40 candidaturas, System Design e negociação',
    weeks: 'Semanas 21 a 24',
    focus: 'Polimento final de deploys, READMEs, mock interviews Java/Spring/Next.js e entrevistas reais.',
    milestone: 'Entrevistas realizadas, processos avançados e conquista da vaga Fullstack/Backend Jr/Pleno.',
  },
];

export const INITIAL_TASKS_SEED: StudyTask[] = [
  // MÊS 1 - JS Moderno & Lógica
  {
    id: 'task-js-57-64',
    month: 1,
    week: 1,
    category: 'javascript',
    title: 'Aulas 57 a 64: Estruturas de Repetição & Lógica',
    description: 'NodeList, While/Do While, Break/Continue, Exercícios de Lógica e Tratamento de Erros (try/catch/throw/finally).',
    status: 'completed',
  },
  {
    id: 'task-js-65-66',
    month: 1,
    week: 2,
    category: 'javascript',
    title: 'Aulas 65 e 66: Temporizadores & Event Loop',
    description: 'setTimeout, setInterval, clearTimeout, clearInterval, padStart e Event Delegation com e.target.',
    status: 'completed',
  },
  {
    id: 'task-js-timer-proj',
    month: 1,
    week: 2,
    category: 'javascript',
    title: 'Projeto Prático: Timer / Cronômetro no DOM',
    description: 'Controle de estado, blindagem contra múltiplos cliques e feedback visual com classes dinâmicas.',
    status: 'completed',
  },
  {
    id: 'task-js-53-67',
    month: 1,
    week: 3,
    category: 'javascript',
    title: 'Aula 53/67: Projeto Lista de Tarefas (DOM + localStorage)',
    description: 'Criação dinâmica de nós (createElement), Delegação de Eventos, tecla Enter e persistência com JSON no localStorage.',
    status: 'completed',
  },
  {
    id: 'task-js-54-56',
    month: 1,
    week: 3,
    category: 'javascript',
    title: 'Aulas 54 a 56: Factory Functions, Recursão & Generators',
    description: 'Closures, getters/setters, Recursão vs StackOverflow no Java, e gerador de senhas VIP para BarberPro.',
    status: 'completed',
  },
  {
    id: 'task-js-68-70',
    month: 1,
    week: 4,
    category: 'javascript',
    title: 'Aulas 68 a 70: Módulo Avançado de Funções',
    description: 'Hoisting, arguments, default parameters, rest operator (...args) e escopo léxico.',
    status: 'completed',
  },
  {
    id: 'task-js-arrays-adv',
    month: 1,
    week: 4,
    category: 'javascript',
    title: 'Seção 5: Módulo de Arrays Avançado (100% Concluído)',
    description: 'splice(), map(), filter(), reduce(), pipeline funcional encadeado e otimização de passada única.',
    status: 'completed',
  },

  // MÊS 2 - Objetos, TypeScript, Zod, Docker & CI/CD
  {
    id: 'task-js-objects-adv',
    month: 2,
    week: 5,
    category: 'javascript',
    title: 'Seção 6: Objetos e Prototypes Avançado (Aula 91)',
    description: 'Object.defineProperty, Getters & Setters, métodos úteis de Object, prototype chain e herança.',
    status: 'in_progress',
  },
  {
    id: 'task-js-async-fetch',
    month: 2,
    week: 5,
    category: 'javascript',
    title: 'JS Assíncrono: Promises, Async/Await & Fetch API',
    description: 'Estados resolve/reject, encadeamento, tratamento de erros em redes e consumo de APIs REST.',
    status: 'completed',
  },
  {
    id: 'task-devops-cicd-actions',
    month: 2,
    week: 6,
    category: 'devops',
    title: 'DevOps & CI/CD com GitHub Actions (Certificado Concluído)',
    description: 'Workflows YAML, triggers, GitHub Secrets, Matrix, Deploy Hooks no Render/Vercel e pipeline verde no GymManager.',
    status: 'completed',
  },
  {
    id: 'task-devops-docker-compose',
    month: 2,
    week: 6,
    category: 'devops',
    title: 'Docker & Docker Compose Descomplicado (Em Andamento)',
    description: 'Containers vs VMs, Dockerfile multi-stage, redes, volumes e docker-compose.yml para Postgres local.',
    status: 'in_progress',
  },
  {
    id: 'task-ts-interfaces-types',
    month: 2,
    week: 7,
    category: 'typescript',
    title: 'TypeScript: Tipos Básicos, Interfaces e Type Aliases',
    description: 'Tipagem estática, união de tipos, type guards, interfaces extensíveis vs classes Java.',
    status: 'pending',
  },
  {
    id: 'task-buffer-1',
    month: 2,
    week: 7,
    category: 'buffer',
    title: '🌿 Buffer 1: Consolidação do Caderno & Recuperação',
    description: 'Semana leve programada (redução de 50% no volume). Revisão de anotações, sem pressão de marco novo.',
    status: 'pending',
  },
  {
    id: 'task-ts-generics-zod',
    month: 2,
    week: 8,
    category: 'typescript',
    title: 'TypeScript Generics & Validação em Runtime com Zod',
    description: 'Generics avançados (comparação direta com Java <T>), Schemas Zod, inferência de tipos e parse seguro.',
    status: 'pending',
  },

  // MÊS 3 - Next.js 15+ & BarberPro
  {
    id: 'task-next-app-router',
    month: 3,
    week: 9,
    category: 'nextjs',
    title: 'Next.js 15+ App Router: Server vs Client Components',
    description: 'Arquitetura híbrida de renderização, streaming com Suspense e zero vazamento de segredos no cliente.',
    status: 'pending',
  },
  {
    id: 'task-next-server-actions',
    month: 3,
    week: 10,
    category: 'nextjs',
    title: 'Server Actions & Mutação de Dados Segura',
    description: 'Submissão de formulários sem APIs REST intermediárias, revalidação de tag/path e feedback tátil.',
    status: 'pending',
  },
  {
    id: 'task-next-barberpro-ui',
    month: 3,
    week: 11,
    category: 'nextjs',
    title: 'BarberPro: Portal Público + Painel Admin Dark Gold',
    description: 'Design System Dark Vintage Barber, agendamento em 3 etapas sem login obrigatório e tolerância de cancelamento.',
    status: 'completed',
  },
  {
    id: 'task-next-deploy-homolog',
    month: 3,
    week: 12,
    category: 'nextjs',
    title: 'Marco Mês 3: BarberPro 100% Homologado na Vercel',
    description: 'Testes de estresse de 370 requisições simultâneas, zero double-booking e banco Neon PostgreSQL.',
    status: 'completed',
  },

  // MÊS 4 - Spring Boot 3 Core & JPA
  {
    id: 'task-spring-rest-jpa',
    month: 4,
    week: 13,
    category: 'java',
    title: 'Spring Boot 3: REST APIs Limpas e Spring Data JPA',
    description: 'Estruturação Controller -> Service -> Repository, DTOs imutáveis com Java Records e paginação eficiente.',
    status: 'completed',
  },
  {
    id: 'task-spring-flyway-swagger',
    month: 4,
    week: 14,
    category: 'java',
    title: 'Flyway Migrations (V1 a V16) & Swagger OpenAPI 3',
    description: 'Versionamento estrito de banco de dados relacional, rollback seguro e documentação interativa.',
    status: 'completed',
  },
  {
    id: 'task-buffer-2',
    month: 4,
    week: 15,
    category: 'buffer',
    title: '🌿 Buffer 2: Semana Leve & Descanso Ativo',
    description: 'Revisão do código da API, refatoração de testes unitários e recuperação física.',
    status: 'pending',
  },
  {
    id: 'task-spring-error-handling',
    month: 4,
    week: 16,
    category: 'java',
    title: 'Tratamento Global de Erros (@ControllerAdvice) & AppSec',
    description: 'Respostas RFC 7807 (ProblemDetail), sanitização de stacktrace em produção e Rate Limiting deslizante.',
    status: 'completed',
  },

  // MÊS 5 - Segurança, Multi-Tenancy & Vagas
  {
    id: 'task-spring-security-jwt',
    month: 5,
    week: 17,
    category: 'java',
    title: 'Spring Security 6 + JWT Stateless com Fail-Closed',
    description: 'Filtro customizado de autenticação, expiração, renovação de tokens e claims de tenant_id.',
    status: 'completed',
  },
  {
    id: 'task-spring-multi-tenant',
    month: 5,
    week: 18,
    category: 'java',
    title: 'Arquitetura Multi-Tenant com AspectJ AOP & Hibernate Filter',
    description: 'Isolamento de dados a nível de query SQL automática, blindagem contra IDOR e testes determinísticos JUnit 5.',
    status: 'completed',
  },
  {
    id: 'task-career-linkedin-revamp',
    month: 5,
    week: 19,
    category: 'carreira',
    title: 'Revamp Completo do LinkedIn & Currículo Fullstack/Backend',
    description: 'Título magnético, projetos BarberPro e ObraSync destacados com links e métricas reais de performance.',
    status: 'pending',
  },
  {
    id: 'task-career-funnel-20',
    month: 5,
    week: 20,
    category: 'carreira',
    title: 'Marco Mês 5: 20 Candidaturas Estratégicas + 2 Posts Técnicos',
    description: 'Disparar candidaturas personalizadas e publicar artigos sobre multi-tenancy ou otimização SSR.',
    status: 'pending',
  },

  // MÊS 6 - Vagas, Live Coding & Contratação
  {
    id: 'task-prep-system-design',
    month: 6,
    week: 21,
    category: 'carreira',
    title: 'System Design Básico para SaaS & Live Coding Java/TS',
    description: 'Estruturação de bancos de dados relacionais, concorrência em agendamentos, cache e algoritmos comuns.',
    status: 'pending',
  },
  {
    id: 'task-prep-bookpromo',
    month: 6,
    week: 22,
    category: 'nextjs',
    title: 'Projeto Integrado Bookpromo-API (Fullstack Showroom)',
    description: 'Aplicação demonstrando domínio de frontend moderno com backend corporativo.',
    status: 'pending',
  },
  {
    id: 'task-career-funnel-30',
    month: 6,
    week: 23,
    category: 'carreira',
    title: 'Intensificação: 30 Candidaturas Adicionais (Total: 50)',
    description: 'Abordagens diretas a recrutadores e tech recruiters no LinkedIn.',
    status: 'pending',
  },
  {
    id: 'task-career-contract-offer',
    month: 6,
    week: 24,
    category: 'carreira',
    title: '🏆 Marco Mês 6: Etapas Finais, Entrevistas & Proposta Aceita',
    description: 'Conquista da vaga de Desenvolvedor Fullstack/Backend (Jr/Pleno). Meta de 180 dias cumprida com excelência!',
    status: 'pending',
  },
];

export const INITIAL_HISTORY_SEED: StudyDayRecord[] = [
  {
    id: 'hist-2026-11-04',
    date: '2026-11-04',
    hours: 2.0,
    topics: ['JavaScript Objetos (Aula 91)', 'Docker Compose & Volumes'],
    notes: 'Revisão profunda de prototypes em JS e configuração do Postgres local no compose do GymManager.',
    dayType: 'trabalho',
    rating: 9,
  },
  {
    id: 'hist-2026-11-03',
    date: '2026-11-03',
    hours: 1.5,
    topics: ['JavaScript Arrays Avançado', 'GitHub Actions CI/CD'],
    notes: 'Pipeline do gym-manager validada com sucesso no GitHub Actions. Exercícios de reduce.',
    dayType: 'trabalho',
    rating: 8,
  },
  {
    id: 'hist-2026-11-02',
    date: '2026-11-02',
    hours: 4.0,
    topics: ['Folga Produtiva: Docker Multi-stage', 'BarberPro Estresse'],
    notes: 'Dia de folga com 4 horas de estudo focado. Testes de carga no BarberPro com 370 requisições simultâneas.',
    dayType: 'folga',
    rating: 10,
  },
];

export const INITIAL_STATE: AppState = {
  version: SCHEMA_VERSION,
  settings: {
    totalTargetDays: 180,
    seedCompletedDays: 26, // 26 dias estudados oficialmente
    dailyWorkTargetHours: 2,
    dailyOffTargetHours: 4,
    currentMonth: 2,
    currentWeek: 6,
    lastBackupDate: new Date().toISOString(),
  },
  tasks: INITIAL_TASKS_SEED,
  history: INITIAL_HISTORY_SEED,
  quickSummary: 'Foco atual: Mês 2 - Docker Compose para Postgres local + JavaScript Objetos e Prototypes (Aula 91). Blindagem dopaminérgica ativa!',
};

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function loadAppState(): AppState {
  if (typeof window === 'undefined') {
    return INITIAL_STATE;
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      saveAppState(INITIAL_STATE);
      return INITIAL_STATE;
    }

    const parsed: AppState = JSON.parse(raw);
    
    // Verificação de integridade mínima
    if (!parsed || typeof parsed !== 'object' || !parsed.settings || !Array.isArray(parsed.tasks)) {
      console.warn('Dados inválidos no localStorage. Usando estado inicial seguro.');
      return INITIAL_STATE;
    }

    return parsed;
  } catch (err) {
    console.error('Erro ao ler estado do localStorage:', err);
    return INITIAL_STATE;
  }
}

export function saveAppState(state: AppState): boolean {
  if (typeof window === 'undefined') return false;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (err) {
    console.error('Erro ao salvar no localStorage:', err);
    return false;
  }
}

export function calculateStats(state: AppState) {
  // Dias registrados pelo app
  const loggedDaysCount = state.history.length;
  // Dias totais = seed base (26) + dias novos registrados que não estejam na seed inicial
  // Para cálculo simples e transparente: seedCompletedDays + novos registros posteriores
  // Se o histórico inicial tem 3 registros, calculamos total de dias únicos estudados
  const uniqueDates = new Set(state.history.map((h) => h.date));
  
  // Total de dias efetivos estudados
  // Se o usuário já começou com 26 dias, somamos dias adicionais únicos registrados que não são do histórico seed
  const additionalDays = Math.max(0, uniqueDates.size - INITIAL_HISTORY_SEED.length);
  const totalCompletedDays = state.settings.seedCompletedDays + additionalDays;
  
  const remainingDays = Math.max(0, state.settings.totalTargetDays - totalCompletedDays);
  const progressPercent = Math.min(100, Number(((totalCompletedDays / state.settings.totalTargetDays) * 100).toFixed(1)));

  // Total de horas acumuladas registradas no histórico
  const totalHoursLogged = state.history.reduce((acc, cur) => acc + (cur.hours || 0), 0);

  // Horas estudadas hoje
  const todayStr = getTodayDateString();
  const todayRecords = state.history.filter((h) => h.date === todayStr);
  const todayHoursLogged = todayRecords.reduce((acc, cur) => acc + (cur.hours || 0), 0);

  // Status de tarefas
  const completedTasks = state.tasks.filter((t) => t.status === 'completed').length;
  const inProgressTasks = state.tasks.filter((t) => t.status === 'in_progress').length;
  const pendingTasks = state.tasks.filter((t) => t.status === 'pending').length;

  return {
    totalCompletedDays,
    remainingDays,
    progressPercent,
    totalHoursLogged,
    todayHoursLogged,
    loggedDaysCount,
    completedTasks,
    inProgressTasks,
    pendingTasks,
  };
}

export function isBackupWarningNeeded(lastBackupDateStr?: string): boolean {
  if (!lastBackupDateStr) return true;
  try {
    const lastDate = new Date(lastBackupDateStr);
    const now = new Date();
    const diffDays = (now.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24);
    return diffDays >= 7; // Avisar se passou mais de 7 dias
  } catch {
    return true;
  }
}

