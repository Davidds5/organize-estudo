import { AppState, StudyTask, StudyDayRecord, MonthModule, LeaderboardUser } from '@/types';

export const SCHEMA_VERSION = 3;
export const STORAGE_KEY = 'organize_estudo_data_v3';
export const LEGACY_KEY_V2 = 'organize_estudo_data_v2';
export const LEGACY_KEY_V1 = 'organize_estudo_data_v1';

export const DEFAULT_MONTH_MODULES: MonthModule[] = [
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
    description: 'NodeList, While/Do While, Break/Continue, Exercícios de Lógica e Tratamento de Erros.',
    status: 'completed',
    order: 1,
    estimatedHours: 4,
    spentHours: 4.5,
    subtasks: [
      { id: 'sub-1', title: 'NodeList e seleção de elementos', completed: true },
      { id: 'sub-2', title: 'Estruturas while e do-while', completed: true },
      { id: 'sub-3', title: 'Tratamento de erros try/catch/finally', completed: true },
    ],
  },
  {
    id: 'task-js-65-66',
    month: 1,
    week: 2,
    category: 'javascript',
    title: 'Aulas 65 e 66: Temporizadores & Event Loop',
    description: 'setTimeout, setInterval, clearTimeout, clearInterval, padStart e Event Delegation.',
    status: 'completed',
    order: 2,
    estimatedHours: 3,
    spentHours: 3,
    subtasks: [
      { id: 'sub-4', title: 'setTimeout e clearTimeout', completed: true },
      { id: 'sub-5', title: 'setInterval com formatação padStart', completed: true },
    ],
  },
  {
    id: 'task-js-timer-proj',
    month: 1,
    week: 2,
    category: 'javascript',
    title: 'Projeto Prático: Timer / Cronômetro no DOM',
    description: 'Controle de estado, blindagem contra múltiplos cliques e feedback visual.',
    status: 'completed',
    order: 3,
    estimatedHours: 3,
    spentHours: 3.5,
  },
  {
    id: 'task-js-53-67',
    month: 1,
    week: 3,
    category: 'javascript',
    title: 'Aula 53/67: Projeto Lista de Tarefas (DOM + localStorage)',
    description: 'Criação dinâmica de nós (createElement), Delegação de Eventos e persistência.',
    status: 'completed',
    order: 4,
    estimatedHours: 4,
    spentHours: 4,
  },
  {
    id: 'task-js-54-56',
    month: 1,
    week: 3,
    category: 'javascript',
    title: 'Aulas 54 a 56: Factory Functions, Recursão & Generators',
    description: 'Closures, getters/setters, Recursão e gerador de senhas VIP para BarberPro.',
    status: 'completed',
    order: 5,
    estimatedHours: 4,
    spentHours: 4,
  },
  {
    id: 'task-js-68-70',
    month: 1,
    week: 4,
    category: 'javascript',
    title: 'Aulas 68 a 70: Módulo Avançado de Funções',
    description: 'Hoisting, arguments, default parameters, rest operator (...args) e escopo léxico.',
    status: 'completed',
    order: 6,
    estimatedHours: 3,
    spentHours: 3,
  },
  {
    id: 'task-js-arrays-adv',
    month: 1,
    week: 4,
    category: 'javascript',
    title: 'Seção 5: Módulo de Arrays Avançado (100% Concluído)',
    description: 'splice(), map(), filter(), reduce(), pipeline funcional encadeado e passada única.',
    status: 'completed',
    order: 7,
    estimatedHours: 5,
    spentHours: 6,
  },

  // MÊS 2 - Objetos, TypeScript, Zod, Docker & CI/CD
  {
    id: 'task-js-objects-adv',
    month: 2,
    week: 5,
    category: 'javascript',
    title: 'Seção 6: Objetos e Prototypes Avançado (Aula 91)',
    description: 'Object.defineProperty, Getters & Setters, métodos úteis de Object, prototype chain.',
    status: 'in_progress',
    order: 8,
    estimatedHours: 4,
    spentHours: 2.5,
    subtasks: [
      { id: 'sub-obj-1', title: 'Revisão de literais e Object.freeze', completed: true },
      { id: 'sub-obj-2', title: 'Object.defineProperty e defineProperties', completed: true },
      { id: 'sub-obj-3', title: 'Getters e Setters em factory functions', completed: true },
      { id: 'sub-obj-4', title: 'Prototypes e herança prototypal (Aula 91)', completed: false },
    ],
  },
  {
    id: 'task-js-async-fetch',
    month: 2,
    week: 5,
    category: 'javascript',
    title: 'JS Assíncrono: Promises, Async/Await & Fetch API',
    description: 'Estados resolve/reject, encadeamento, tratamento de erros e consumo de APIs REST.',
    status: 'completed',
    order: 9,
    estimatedHours: 4,
    spentHours: 4,
  },
  {
    id: 'task-devops-cicd-actions',
    month: 2,
    week: 6,
    category: 'devops',
    title: 'DevOps & CI/CD com GitHub Actions (Certificado Concluído)',
    description: 'Workflows YAML, triggers, GitHub Secrets, Matrix e Deploy Hooks no Render/Vercel.',
    status: 'completed',
    order: 10,
    estimatedHours: 5,
    spentHours: 6,
  },
  {
    id: 'task-devops-docker-compose',
    month: 2,
    week: 6,
    category: 'devops',
    title: 'Docker & Docker Compose Descomplicado (Em Andamento)',
    description: 'Containers vs VMs, Dockerfile multi-stage, redes, volumes e compose para Postgres.',
    status: 'in_progress',
    order: 11,
    estimatedHours: 6,
    spentHours: 3.5,
    subtasks: [
      { id: 'sub-dk-1', title: 'Instalação e conceitos de imagens vs containers', completed: true },
      { id: 'sub-dk-2', title: 'Dockerfile multi-stage para Node e Spring', completed: true },
      { id: 'sub-dk-3', title: 'Volumes persistentes e redes isoladas', completed: false },
      { id: 'sub-dk-4', title: 'docker-compose com Postgres para o GymManager', completed: false },
    ],
  },
  {
    id: 'task-ts-interfaces-types',
    month: 2,
    week: 7,
    category: 'typescript',
    title: 'TypeScript: Tipos Básicos, Interfaces e Type Aliases',
    description: 'Tipagem estática, união de tipos, type guards, interfaces extensíveis vs classes Java.',
    status: 'pending',
    order: 12,
    estimatedHours: 4,
    spentHours: 0,
  },
  {
    id: 'task-buffer-1',
    month: 2,
    week: 7,
    category: 'buffer',
    title: '🌿 Buffer 1: Consolidação do Caderno & Recuperação',
    description: 'Semana leve programada (redução de 50% no volume). Revisão de anotações.',
    status: 'pending',
    order: 13,
    estimatedHours: 2,
    spentHours: 0,
  },
  {
    id: 'task-ts-generics-zod',
    month: 2,
    week: 8,
    category: 'typescript',
    title: 'TypeScript Generics & Validação em Runtime com Zod',
    description: 'Generics avançados, Schemas Zod, inferência de tipos e parse seguro.',
    status: 'pending',
    order: 14,
    estimatedHours: 5,
    spentHours: 0,
  },

  // MÊS 3 - Next.js 15+ & BarberPro
  {
    id: 'task-next-app-router',
    month: 3,
    week: 9,
    category: 'nextjs',
    title: 'Next.js 15+ App Router: Server vs Client Components',
    description: 'Arquitetura híbrida de renderização, streaming com Suspense e zero vazamento de segredos.',
    status: 'pending',
    order: 15,
    estimatedHours: 4,
    spentHours: 0,
  },
  {
    id: 'task-next-server-actions',
    month: 3,
    week: 10,
    category: 'nextjs',
    title: 'Server Actions & Mutação de Dados Segura',
    description: 'Submissão de formulários sem APIs REST intermediárias, revalidação e feedback tátil.',
    status: 'pending',
    order: 16,
    estimatedHours: 4,
    spentHours: 0,
  },
  {
    id: 'task-next-barberpro-ui',
    month: 3,
    week: 11,
    category: 'nextjs',
    title: 'BarberPro: Portal Público + Painel Admin Dark Gold',
    description: 'Design System Dark Vintage Barber, agendamento em 3 etapas sem login obrigatório.',
    status: 'completed',
    order: 17,
    estimatedHours: 12,
    spentHours: 14,
  },
  {
    id: 'task-next-deploy-homolog',
    month: 3,
    week: 12,
    category: 'nextjs',
    title: 'Marco Mês 3: BarberPro 100% Homologado na Vercel',
    description: 'Testes de estresse de 370 requisições simultâneas e banco Neon PostgreSQL.',
    status: 'completed',
    order: 18,
    estimatedHours: 6,
    spentHours: 7,
  },

  // MÊS 4 - Spring Boot 3 Core & JPA
  {
    id: 'task-spring-rest-jpa',
    month: 4,
    week: 13,
    category: 'java',
    title: 'Spring Boot 3: REST APIs Limpas e Spring Data JPA',
    description: 'Estruturação Controller -> Service -> Repository, DTOs imutáveis com Java Records.',
    status: 'completed',
    order: 19,
    estimatedHours: 8,
    spentHours: 8,
  },
  {
    id: 'task-spring-flyway-swagger',
    month: 4,
    week: 14,
    category: 'java',
    title: 'Flyway Migrations (V1 a V16) & Swagger OpenAPI 3',
    description: 'Versionamento estrito de banco de dados relacional, rollback seguro e documentação.',
    status: 'completed',
    order: 20,
    estimatedHours: 6,
    spentHours: 6,
  },
  {
    id: 'task-buffer-2',
    month: 4,
    week: 15,
    category: 'buffer',
    title: '🌿 Buffer 2: Semana Leve & Descanso Ativo',
    description: 'Revisão do código da API, refatoração de testes unitários e recuperação.',
    status: 'pending',
    order: 21,
    estimatedHours: 2,
    spentHours: 0,
  },
  {
    id: 'task-spring-error-handling',
    month: 4,
    week: 16,
    category: 'java',
    title: 'Tratamento Global de Erros (@ControllerAdvice) & AppSec',
    description: 'Respostas RFC 7807 (ProblemDetail), sanitização de stacktrace e Rate Limiting.',
    status: 'completed',
    order: 22,
    estimatedHours: 5,
    spentHours: 5,
  },

  // MÊS 5 - Segurança, Multi-Tenancy & Vagas
  {
    id: 'task-spring-security-jwt',
    month: 5,
    week: 17,
    category: 'java',
    title: 'Spring Security 6 + JWT Stateless com Fail-Closed',
    description: 'Filtro customizado de autenticação, expiração, renovação e claims de tenant_id.',
    status: 'completed',
    order: 23,
    estimatedHours: 8,
    spentHours: 8,
  },
  {
    id: 'task-spring-multi-tenant',
    month: 5,
    week: 18,
    category: 'java',
    title: 'Arquitetura Multi-Tenant com AspectJ AOP & Hibernate Filter',
    description: 'Isolamento de dados a nível de query SQL automática, blindagem contra IDOR.',
    status: 'completed',
    order: 24,
    estimatedHours: 10,
    spentHours: 11,
  },
  {
    id: 'task-career-linkedin-revamp',
    month: 5,
    week: 19,
    category: 'carreira',
    title: 'Revamp Completo do LinkedIn & Currículo Fullstack/Backend',
    description: 'Título magnético, projetos BarberPro e ObraSync destacados com links e métricas.',
    status: 'pending',
    order: 25,
    estimatedHours: 4,
    spentHours: 0,
  },
  {
    id: 'task-career-funnel-20',
    month: 5,
    week: 20,
    category: 'carreira',
    title: 'Marco Mês 5: 20 Candidaturas Estratégicas + 2 Posts Técnicos',
    description: 'Disparar candidaturas personalizadas e publicar artigos sobre multi-tenancy.',
    status: 'pending',
    order: 26,
    estimatedHours: 6,
    spentHours: 0,
  },

  // MÊS 6 - Vagas, Live Coding & Contratação
  {
    id: 'task-prep-system-design',
    month: 6,
    week: 21,
    category: 'carreira',
    title: 'System Design Básico para SaaS & Live Coding Java/TS',
    description: 'Estruturação de bancos de dados relacionais, concorrência, cache e algoritmos.',
    status: 'pending',
    order: 27,
    estimatedHours: 8,
    spentHours: 0,
  },
  {
    id: 'task-prep-bookpromo',
    month: 6,
    week: 22,
    category: 'nextjs',
    title: 'Projeto Integrado Bookpromo-API (Fullstack Showroom)',
    description: 'Aplicação demonstrando domínio de frontend moderno com backend corporativo.',
    status: 'pending',
    order: 28,
    estimatedHours: 10,
    spentHours: 0,
  },
  {
    id: 'task-career-funnel-30',
    month: 6,
    week: 23,
    category: 'carreira',
    title: 'Intensificação: 30 Candidaturas Adicionais (Total: 50)',
    description: 'Abordagens diretas a recrutadores e tech recruiters no LinkedIn.',
    status: 'pending',
    order: 29,
    estimatedHours: 10,
    spentHours: 0,
  },
  {
    id: 'task-career-contract-offer',
    month: 6,
    week: 24,
    category: 'carreira',
    title: '🏆 Marco Mês 6: Etapas Finais, Entrevistas & Proposta Aceita',
    description: 'Conquista da vaga de Desenvolvedor Fullstack/Backend (Jr/Pleno).',
    status: 'pending',
    order: 30,
    estimatedHours: 10,
    spentHours: 0,
  },
];

export const INITIAL_HISTORY_SEED: StudyDayRecord[] = [
  {
    id: 'hist-2026-11-04',
    date: '2026-11-04',
    hours: 2.0,
    topics: ['JavaScript Objetos (Aula 91)', 'Docker Compose & Volumes'],
    notes: 'Revisão de prototypes e configuração do Postgres local no compose do GymManager.',
    dayType: 'trabalho',
    rating: 9,
    taskId: 'task-js-objects-adv',
    taskTitle: 'Seção 6: Objetos e Prototypes Avançado (Aula 91)',
  },
  {
    id: 'hist-2026-11-03',
    date: '2026-11-03',
    hours: 1.5,
    topics: ['JavaScript Arrays Avançado', 'GitHub Actions CI/CD'],
    notes: 'Pipeline do gym-manager validada com sucesso no GitHub Actions.',
    dayType: 'trabalho',
    rating: 8,
    taskId: 'task-devops-cicd-actions',
    taskTitle: 'DevOps & CI/CD com GitHub Actions (Certificado Concluído)',
  },
  {
    id: 'hist-2026-11-02',
    date: '2026-11-02',
    hours: 4.0,
    topics: ['Folga Produtiva: Docker Multi-stage', 'BarberPro Estresse'],
    notes: 'Dia de folga com 4 horas de estudo focado. Testes de carga no BarberPro.',
    dayType: 'folga',
    rating: 10,
    taskId: 'task-next-deploy-homolog',
    taskTitle: 'Marco Mês 3: BarberPro 100% Homologado na Vercel',
  },
];

export const INITIAL_LEADERBOARD_SEED: LeaderboardUser[] = [
  {
    id: 'user-david',
    name: 'David (Clovin DEV)',
    hoursThisWeek: 7.5,
    hoursTotal: 58.5,
    streakDays: 3,
    currentGoal: 'Meta 180 Dias • Mês 2 (TypeScript & Docker)',
    isCurrentUser: true,
  },
  {
    id: 'user-lucas',
    name: 'Lucas Dev',
    hoursThisWeek: 6.0,
    hoursTotal: 46.0,
    streakDays: 4,
    currentGoal: 'Spring Boot 3 REST & Microservices',
  },
  {
    id: 'user-mateus',
    name: 'Mateus Silva',
    hoursThisWeek: 5.5,
    hoursTotal: 39.0,
    streakDays: 2,
    currentGoal: 'Next.js 15 App Router & Server Actions',
  },
  {
    id: 'user-rodrigo',
    name: 'Rodrigo Lima',
    hoursThisWeek: 4.0,
    hoursTotal: 32.5,
    streakDays: 1,
    currentGoal: 'Java 21 Core & Algoritmos',
  },
  {
    id: 'user-camila',
    name: 'Camila Santos',
    hoursThisWeek: 3.5,
    hoursTotal: 28.0,
    streakDays: 2,
    currentGoal: 'TypeScript & Validação com Zod',
  },
];

export const INITIAL_STATE: AppState = {
  version: SCHEMA_VERSION,
  settings: {
    totalTargetDays: 180,
    seedCompletedDays: 26,
    dailyWorkTargetHours: 2,
    dailyOffTargetHours: 4,
    currentMonth: 2,
    currentWeek: 6,
    lastBackupDate: new Date().toISOString(),
    pomodoroConfig: {
      focusMinutes: 30, // regra dos 30 minutos solicitada
      shortBreakMinutes: 5, // 5 min de descanso
      longBreakMinutes: 15,
      cyclesBeforeLongBreak: 4,
    },
  },
  tasks: INITIAL_TASKS_SEED,
  history: INITIAL_HISTORY_SEED,
  months: DEFAULT_MONTH_MODULES,
  leaderboard: INITIAL_LEADERBOARD_SEED,
  quickSummary: 'Foco atual: Mês 2 - Docker Compose para Postgres local + JavaScript Objetos e Prototypes (Aula 91). Pomodoro tradicional ativo: 30m foco / 5m descanso!',
};

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDateBr(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

// Migração segura para schema v3
function migrateState(rawState: any): AppState {
  if (!rawState || typeof rawState !== 'object') {
    return INITIAL_STATE;
  }

  const baseSettings = rawState.settings || {};
  const pomodoroConfig = baseSettings.pomodoroConfig || {
    focusMinutes: 30,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    cyclesBeforeLongBreak: 4,
  };

  const settings: AppState['settings'] = {
    totalTargetDays: Number(baseSettings.totalTargetDays) || 180,
    seedCompletedDays: Number(baseSettings.seedCompletedDays ?? 26),
    dailyWorkTargetHours: Number(baseSettings.dailyWorkTargetHours) || 2,
    dailyOffTargetHours: Number(baseSettings.dailyOffTargetHours) || 4,
    currentMonth: Number(baseSettings.currentMonth) || 2,
    currentWeek: Number(baseSettings.currentWeek) || 6,
    lastBackupDate: baseSettings.lastBackupDate || new Date().toISOString(),
    pomodoroConfig,
  };

  const tasks: StudyTask[] = Array.isArray(rawState.tasks)
    ? rawState.tasks.map((t: any, idx: number) => ({
        ...t,
        order: t.order ?? idx + 1,
        subtasks: Array.isArray(t.subtasks) ? t.subtasks : [],
        estimatedHours: t.estimatedHours ?? 2,
        spentHours: t.spentHours ?? 0,
      }))
    : INITIAL_TASKS_SEED;

  const history: StudyDayRecord[] = Array.isArray(rawState.history)
    ? rawState.history
    : INITIAL_HISTORY_SEED;

  const months: MonthModule[] = Array.isArray(rawState.months) && rawState.months.length > 0
    ? rawState.months
    : DEFAULT_MONTH_MODULES;

  const leaderboard: LeaderboardUser[] = Array.isArray(rawState.leaderboard) && rawState.leaderboard.length > 0
    ? rawState.leaderboard
    : INITIAL_LEADERBOARD_SEED;

  return {
    version: SCHEMA_VERSION,
    settings,
    tasks,
    history,
    months,
    leaderboard,
    quickSummary: rawState.quickSummary || INITIAL_STATE.quickSummary,
  };
}

export function loadAppState(): AppState {
  if (typeof window === 'undefined') return INITIAL_STATE;

  try {
    const rawV3 = localStorage.getItem(STORAGE_KEY);
    if (rawV3) return migrateState(JSON.parse(rawV3));

    const rawV2 = localStorage.getItem(LEGACY_KEY_V2);
    if (rawV2) {
      const migrated = migrateState(JSON.parse(rawV2));
      saveAppState(migrated);
      return migrated;
    }

    const rawV1 = localStorage.getItem(LEGACY_KEY_V1);
    if (rawV1) {
      const migrated = migrateState(JSON.parse(rawV1));
      saveAppState(migrated);
      return migrated;
    }

    saveAppState(INITIAL_STATE);
    return INITIAL_STATE;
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

export interface DayBarData {
  date: string;
  dayLabel: string;
  shortDate: string;
  hours: number;
  isToday: boolean;
}

export interface ChartDataPoint {
  label: string;
  subLabel?: string;
  hours: number;
  isCurrent?: boolean;
}

// Retorna dados comparativos por Semana (últimas 6 semanas)
export function getChartDataByWeek(history: StudyDayRecord[]): ChartDataPoint[] {
  const points: ChartDataPoint[] = [];
  const today = new Date();

  for (let i = 5; i >= 0; i--) {
    const endOfWeek = new Date(today);
    endOfWeek.setDate(today.getDate() - i * 7);
    const startOfWeek = new Date(endOfWeek);
    startOfWeek.setDate(endOfWeek.getDate() - 6);

    const startStr = startOfWeek.toISOString().slice(0, 10);
    const endStr = endOfWeek.toISOString().slice(0, 10);

    const weekHours = history
      .filter((h) => h.date >= startStr && h.date <= endStr)
      .reduce((acc, cur) => acc + (cur.hours || 0), 0);

    const label = i === 0 ? 'Esta Semana' : i === 1 ? 'Semana Passada' : `Sem -${i}`;
    const subLabel = `${startStr.slice(8, 10)}/${startStr.slice(5, 7)} a ${endStr.slice(8, 10)}/${endStr.slice(5, 7)}`;

    points.push({
      label,
      subLabel,
      hours: Number(weekHours.toFixed(1)),
      isCurrent: i === 0,
    });
  }

  return points;
}

// Retorna dados comparativos por Mês (últimos 6 meses)
export function getChartDataByMonth(history: StudyDayRecord[]): ChartDataPoint[] {
  const points: ChartDataPoint[] = [];
  const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const today = new Date();

  for (let i = 5; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const prefix = `${yyyy}-${mm}`;

    const monthHours = history
      .filter((h) => h.date.startsWith(prefix))
      .reduce((acc, cur) => acc + (cur.hours || 0), 0);

    points.push({
      label: monthNames[d.getMonth()],
      subLabel: String(yyyy),
      hours: Number(monthHours.toFixed(1)),
      isCurrent: i === 0,
    });
  }

  return points;
}

// Retorna dados comparativos por Ano
export function getChartDataByYear(history: StudyDayRecord[]): ChartDataPoint[] {
  const currentYear = new Date().getFullYear();
  const years = [currentYear - 1, currentYear];

  return years.map((y) => {
    const sum = history
      .filter((h) => h.date.startsWith(String(y)))
      .reduce((acc, cur) => acc + (cur.hours || 0), 0);
    return {
      label: String(y),
      hours: Number(sum.toFixed(1)),
      isCurrent: y === currentYear,
    };
  });
}

export function calculateStats(state: AppState) {
  const totalHoursLogged = state.history.reduce((acc, cur) => acc + (cur.hours || 0), 0);
  const uniqueDates = new Set(state.history.map((h) => h.date).filter(Boolean));
  const distinctDaysLogged = uniqueDates.size;

  const seedDates = new Set(INITIAL_HISTORY_SEED.map((h) => h.date));
  let additionalDistinctDays = 0;
  uniqueDates.forEach((d) => {
    if (!seedDates.has(d)) {
      additionalDistinctDays++;
    }
  });

  const totalCompletedDays = state.settings.seedCompletedDays + additionalDistinctDays;
  const remainingDays = Math.max(0, state.settings.totalTargetDays - totalCompletedDays);
  const progressPercent = Math.min(
    100,
    Number(((totalCompletedDays / state.settings.totalTargetDays) * 100).toFixed(1))
  );

  const todayStr = getTodayDateString();
  const todayRecords = state.history.filter((h) => h.date === todayStr);
  const todayHoursLogged = todayRecords.reduce((acc, cur) => acc + (cur.hours || 0), 0);

  const avgHoursPerSession =
    state.history.length > 0
      ? Number((totalHoursLogged / state.history.length).toFixed(1))
      : 0;

  const avgHoursPerStudyDay =
    distinctDaysLogged > 0
      ? Number((totalHoursLogged / distinctDaysLogged).toFixed(1))
      : 0;

  // Gráfico dos últimos 7 dias
  const last7Days: DayBarData[] = [];
  const dayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const today = new Date();

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const dStr = `${yyyy}-${mm}-${dd}`;

    const recordsOnDate = state.history.filter((h) => h.date === dStr);
    const sumHours = recordsOnDate.reduce((acc, cur) => acc + (cur.hours || 0), 0);

    last7Days.push({
      date: dStr,
      dayLabel: dayNames[d.getDay()],
      shortDate: `${dd}/${mm}`,
      hours: Number(sumHours.toFixed(1)),
      isToday: dStr === todayStr,
    });
  }

  // Sequência Atual (Streak) e Recorde
  const sortedDatesAsc = Array.from(uniqueDates).sort();
  let currentStreak = 0;
  let maxStreak = 0;

  if (sortedDatesAsc.length > 0) {
    let tempStreak = 1;
    maxStreak = 1;

    for (let i = 1; i < sortedDatesAsc.length; i++) {
      const prev = new Date(sortedDatesAsc[i - 1] + 'T00:00:00');
      const curr = new Date(sortedDatesAsc[i] + 'T00:00:00');
      const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        tempStreak++;
        if (tempStreak > maxStreak) maxStreak = tempStreak;
      } else if (diffDays > 1) {
        tempStreak = 1;
      }
    }

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

    const hasStudiedToday = uniqueDates.has(todayStr);
    const hasStudiedYesterday = uniqueDates.has(yesterdayStr);

    if (hasStudiedToday || hasStudiedYesterday) {
      currentStreak = 1;
      const checkDate = hasStudiedToday ? new Date(today) : new Date(yesterday);

      while (true) {
        checkDate.setDate(checkDate.getDate() - 1);
        const cStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, '0')}-${String(checkDate.getDate()).padStart(2, '0')}`;
        if (uniqueDates.has(cStr)) {
          currentStreak++;
        } else {
          break;
        }
      }
    }
  }

  if (currentStreak > maxStreak) maxStreak = currentStreak;

  // Projeção de Término
  const studyDaysLast7 = last7Days.filter((d) => d.hours > 0).length;
  const studyDaysPerWeek = Math.max(2, studyDaysLast7 > 0 ? studyDaysLast7 : 5);
  const calendarDaysNeeded = Math.ceil((remainingDays / studyDaysPerWeek) * 7);

  const projectedDate = new Date();
  projectedDate.setDate(projectedDate.getDate() + calendarDaysNeeded);
  const projectedDateStr = formatDateBr(
    `${projectedDate.getFullYear()}-${String(projectedDate.getMonth() + 1).padStart(2, '0')}-${String(projectedDate.getDate()).padStart(2, '0')}`
  );

  // Status das Tarefas
  const totalTasks = state.tasks.length;
  const completedTasks = state.tasks.filter((t) => t.status === 'completed').length;
  const inProgressTasks = state.tasks.filter((t) => t.status === 'in_progress').length;
  const pendingTasks = state.tasks.filter((t) => t.status === 'pending').length;

  return {
    totalCompletedDays,
    remainingDays,
    progressPercent,
    totalHoursLogged,
    todayHoursLogged,
    distinctDaysLogged,
    avgHoursPerSession,
    avgHoursPerStudyDay,
    last7Days,
    currentStreak,
    maxStreak,
    projectedDateStr,
    totalTasks,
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
    return diffDays >= 7;
  } catch {
    return true;
  }
}
