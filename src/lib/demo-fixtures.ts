import type { AuthUser, MonthModule, PlanItem, StudyDayRecord, StudySettings, StudyTask } from "@/types";
import { DEMO_SESSION } from "./demo-session";
import { LEGAL_CONFIG } from "./legal-config";

const timezone = "America/Sao_Paulo";
const calendar = new Intl.DateTimeFormat("en-CA", {
  timeZone: timezone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function dayAt(now: Date, offset = 0): string {
  const date = new Date(`${calendar.format(now)}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

export function getDemoUser(now = new Date()): AuthUser {
  return {
    id: DEMO_SESSION.userId,
    name: DEMO_SESSION.displayName,
    displayName: DEMO_SESSION.displayName,
    email: DEMO_SESSION.email,
    role: DEMO_SESSION.role,
    status: "ACTIVE",
    baseDays: 34,
    timezone,
    showInRanking: false,
    targetDays: 180,
    acceptedTermsAt: `${dayAt(now, -48)}T12:00:00.000Z`,
    termsVersion: LEGAL_CONFIG.versionCode,
    isDemo: true,
  };
}

export function getDemoMonths(): MonthModule[] {
  return [
    { month: 1, title: "Fundamentos de TypeScript", subtitle: "Do JavaScript ao domínio tipado", weeks: "Semanas 1–4", focus: "Tipos, generics e validação de dados externos", milestone: "CLI para importar registros de estudo com validação" },
    { month: 2, title: "Interfaces com React", subtitle: "Componentes, formulários e acessibilidade", weeks: "Semanas 5–8", focus: "Composição, estado e navegação por teclado", milestone: "Painel responsivo de progresso com filtros" },
    { month: 3, title: "Aplicações com Next.js", subtitle: "Da interface ao servidor", weeks: "Semanas 9–12", focus: "App Router, limites cliente/servidor e tratamento de falhas", milestone: "Painel com rotas privadas e estados de carregamento" },
    { month: 4, title: "APIs com Node.js", subtitle: "Contratos HTTP e regras de negócio", weeks: "Semanas 13–16", focus: "Validação, observabilidade e idempotência", milestone: "API de agenda com erros previsíveis e documentação" },
    { month: 5, title: "Persistência com PostgreSQL", subtitle: "Modelagem e consultas para o painel", weeks: "Semanas 17–20", focus: "Chaves, índices, transações e agregações", milestone: "Relatório semanal com consultas verificadas via EXPLAIN" },
    { month: 6, title: "Testes e entrega", subtitle: "Qualidade do código à experiência final", weeks: "Semanas 21–24", focus: "Testes unitários, integração e Playwright", milestone: "Projeto de portfólio com CI e fluxo principal coberto" },
  ];
}

type Lesson = {
  month: number;
  week: number;
  category: StudyTask["category"];
  title: string;
  description: string;
  estimatedHours: number;
  spentHours: number;
  steps: [string, string];
};

const lessons: Lesson[] = [
  { month: 1, week: 1, category: "typescript", title: "Modelar sessões de estudo com TypeScript", description: "Modele atividades e pausas com uniões discriminadas e valide todos os casos em tempo de compilação.", estimatedHours: 4, spentHours: 3.5, steps: ["Definir os tipos de sessão", "Implementar tratamento exaustivo"] },
  { month: 1, week: 3, category: "typescript", title: "Validar uma importação de registros", description: "Transforme entradas desconhecidas em registros tipados e apresente erros por linha.", estimatedHours: 5, spentHours: 5, steps: ["Escrever o esquema de entrada", "Cobrir dados incompletos com testes"] },
  { month: 2, week: 5, category: "javascript", title: "Compor o painel em React", description: "Separe cartões, filtros e totais em componentes com contratos pequenos e previsíveis.", estimatedHours: 6, spentHours: 6, steps: ["Extrair os componentes de resumo", "Implementar filtros controlados"] },
  { month: 2, week: 7, category: "javascript", title: "Criar um formulário acessível", description: "Conecte rótulos, estados de validação e foco ao fluxo de registro de uma sessão.", estimatedHours: 5, spentHours: 4.5, steps: ["Associar erros aos campos", "Revisar a navegação por teclado"] },
  { month: 3, week: 9, category: "nextjs", title: "Separar Server e Client Components", description: "Carregue o resumo no servidor e mantenha a interação dos filtros em uma ilha cliente.", estimatedHours: 6, spentHours: 3, steps: ["Mapear as fronteiras de renderização", "Implementar o resumo e o filtro"] },
  { month: 3, week: 10, category: "nextjs", title: "Tratar carregamento e erros no App Router", description: "Crie estados de carregamento e recuperação para navegação e falhas no painel.", estimatedHours: 4, spentHours: 1, steps: ["Esboçar o skeleton", "Testar a recuperação após erro"] },
  { month: 4, week: 13, category: "javascript", title: "Definir os contratos da API de agenda", description: "Padronize requisições, respostas e erros da API em Node.js.", estimatedHours: 5, spentHours: 0, steps: ["Definir esquemas de entrada", "Documentar respostas HTTP"] },
  { month: 4, week: 15, category: "javascript", title: "Tornar a criação de itens idempotente", description: "Projete o reenvio seguro de uma requisição quando a conexão for interrompida.", estimatedHours: 4, spentHours: 0, steps: ["Definir a chave de idempotência", "Cobrir reenvios concorrentes"] },
  { month: 5, week: 18, category: "geral", title: "Modelar o histórico no PostgreSQL", description: "Modele sessões, tarefas e usuários e compare o custo das consultas com e sem índices.", estimatedHours: 7, spentHours: 0, steps: ["Modelar chaves e restrições", "Avaliar o plano da consulta semanal"] },
  { month: 6, week: 23, category: "devops", title: "Cobrir a jornada principal com Playwright", description: "Valide cadastro, agenda e painel em uma execução isolada de CI.", estimatedHours: 5, spentHours: 0, steps: ["Preparar dados de teste", "Publicar relatórios no CI"] },
];

export function getDemoTasks(now = new Date()): StudyTask[] {
  return lessons.map(({ steps, ...lesson }, index) => {
    const id = `demo-task-${index + 1}`;
    const status = index < 4 ? "completed" : index < 6 ? "in_progress" : "pending";
    return {
      ...lesson,
      id,
      order: index,
      status,
      completedAt: status === "completed" ? `${dayAt(now, -13 + index * 4)}T20:00:00.000Z` : undefined,
      subtasks: steps.map((title, step) => ({
        id: `${id}-step-${step + 1}`,
        title,
        completed: status === "completed" || (status === "in_progress" && step === 0),
      })),
    };
  });
}

const studySessions = [
  { hours: 1.5, topic: "App Router", note: "Comparei os estados de carregamento de duas rotas.", lesson: 5 },
  { hours: 2.25, topic: "Server Components", note: "Extraí a leitura de dados do componente interativo.", lesson: 4 },
  { hours: 1.75, topic: "Acessibilidade", note: "Revisei foco, rótulos e mensagens de erro do formulário.", lesson: 3 },
  { hours: 2, topic: "Formulários React", note: "Modelei os estados de envio e validação dos campos.", lesson: 3 },
  { hours: 3.5, topic: "Navegação por teclado", note: "Validei o formulário inteiro com tabulação e Enter.", lesson: 3 },
  { hours: 3, topic: "Filtros controlados", note: "Implementei filtros com estado derivado e revisei os totais.", lesson: 2 },
  { hours: 1.25, topic: "Composição React", note: "Mapeei responsabilidades dos cartões do painel.", lesson: 2 },
  { hours: 2.5, topic: "Estado e eventos", note: "Simplifiquei o fluxo do filtro de atividades.", lesson: 2 },
  { hours: 2, topic: "Validação de entradas", note: "Cobri linhas sem data ou com horas inválidas.", lesson: 1 },
  { hours: 1.75, topic: "Mensagens de erro", note: "Passei a indicar a linha e o campo que falharam na importação.", lesson: 1 },
  { hours: 2.25, topic: "Generics", note: "Reutilizei o parser em dois formatos de entrada.", lesson: 1 },
  { hours: 4, topic: "Tipos de domínio", note: "Apliquei tipos diferentes para sessões e pausas.", lesson: 0 },
  { hours: 3, topic: "Uniões discriminadas", note: "Exercitei o tratamento exaustivo dos estados da sessão.", lesson: 0 },
  { hours: 1.5, topic: "TypeScript estrito", note: "Ativei o modo estrito e revisei valores opcionais.", lesson: 0 },
];

export function getDemoRecords(now = new Date()): StudyDayRecord[] {
  return studySessions.map(({ hours, topic, note, lesson }, index) => {
    const date = dayAt(now, -index);
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    return {
      id: `demo-record-${date}`,
      date,
      hours,
      topics: [topic],
      notes: note,
      dayType: weekday === 0 || weekday === 6 ? "folga" : "trabalho",
      rating: 7 + (index % 3),
      taskId: `demo-task-${lesson + 1}`,
      taskTitle: lessons[lesson].title,
      source: index % 3 === 0 ? "manual" : "pomodoro",
    };
  });
}

export function getDemoPlanItems(now = new Date()): PlanItem[] {
  const today = dayAt(now);
  const tomorrow = dayAt(now, 1);
  const items: Omit<PlanItem, "id" | "userId">[] = [
    { date: today, title: "Revisar estados de carregamento do painel", taskId: "demo-task-6", taskTitle: lessons[5].title, priority: "alta", plannedMinutes: 45, doneMinutes: 45, status: "concluido", order: 0 },
    { date: today, title: "Mover a consulta de progresso para o servidor", taskId: "demo-task-5", taskTitle: lessons[4].title, priority: "alta", plannedMinutes: 60, doneMinutes: 30, status: "em_andamento", order: 1 },
    { date: tomorrow, title: "Validar a recuperação da tela de erro", taskId: "demo-task-6", taskTitle: lessons[5].title, priority: "media", plannedMinutes: 45, doneMinutes: 0, status: "pendente", order: 0 },
    { date: tomorrow, title: "Desenhar o contrato da API de agenda", taskId: "demo-task-7", taskTitle: lessons[6].title, priority: "media", plannedMinutes: 30, doneMinutes: 0, status: "pendente", order: 1 },
  ];
  return items.map((item, index) => ({ ...item, id: `demo-plan-${index + 1}`, userId: DEMO_SESSION.userId }));
}

export function getDemoPreference(now = new Date()) {
  const pomodoro = { focusMinutes: 30, shortBreakMinutes: 5, longBreakMinutes: 15, cyclesBeforeLongBreak: 4 };
  const settings: StudySettings = {
    totalTargetDays: 180,
    baseDays: 34,
    seedCompletedDays: 34,
    dailyWorkTargetHours: 2,
    dailyOffTargetHours: 4,
    currentMonth: 3,
    currentWeek: 9,
    lastBackupDate: `${dayAt(now, -2)}T12:00:00.000Z`,
    pomodoroConfig: pomodoro,
    deletedTemplateKeys: [],
  };
  return {
    settings,
    pomodoro,
    focusNotes: "Nesta semana, separar o carregamento do painel dos filtros interativos. Depois, validar o estado de erro e registrar as decisões no README do projeto.",
  };
}

export function getDemoCurriculumSummary() {
  return {
    missingMonthsCount: 0,
    missingTasksCount: 0,
    existingMonthsCount: getDemoMonths().length,
    existingTasksCount: lessons.length,
    userEditedCount: 0,
    willAddMonths: [],
    willAddTasks: [],
    message: "A trilha de demonstração é somente leitura.",
  };
}
