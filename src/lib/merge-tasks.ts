import type { StudyTask, MonthModule } from "@/types";
import { INITIAL_TASKS_SEED, DEFAULT_MONTH_MODULES } from "@/lib/storage";

/**
 * Retorna a chave de template canônica da tarefa (ex: 'task-js-57-64').
 * Garante que mesmo que o usuário renomeie o título, a identidade da tarefa do template seja preservada.
 */
export function getTaskTemplateKey(task: {
  id?: string;
  templateKey?: string;
  isCustom?: boolean;
  month?: number;
  week?: number;
  order?: number;
  title?: string;
}): string | null {
  if (task.templateKey) return task.templateKey;

  // 1. Se o ID for idêntico ou prefixado com o ID do template (ex: 'task-js-57-64_userId')
  if (task.id) {
    for (const tmpl of INITIAL_TASKS_SEED) {
      if (task.id === tmpl.id || task.id.startsWith(`${tmpl.id}_`)) {
        return tmpl.id;
      }
    }
  }

  // 2. Se não for customizada e possuir month/week/order correspondentes no template
  if (!task.isCustom && task.month && task.week && task.order) {
    const tmpl = INITIAL_TASKS_SEED.find(
      (t) => t.month === task.month && t.week === task.week && t.order === task.order
    );
    if (tmpl) return tmpl.id;
  }

  // 3. Se não for customizada e possuir título idêntico a uma tarefa do template (ex: reordenada pelo usuário)
  if (!task.isCustom && task.title) {
    const cleanTitle = task.title.trim().toLowerCase();
    const tmpl = INITIAL_TASKS_SEED.find((t) => t.title.trim().toLowerCase() === cleanTitle);
    if (tmpl) return tmpl.id;
  }

  return null;
}

/**
 * Verifica se duas tarefas representam a mesma entidade.
 * REGRA ABSOLUTA: A correspondência é feita por templateKey ou ID, NUNCA apenas pelo título.
 * Isso garante que uma aula renomeada pelo usuário não gere duplicação.
 */
export function isSameTask(
  a: {
    id?: string;
    templateKey?: string;
    isCustom?: boolean;
    month?: number;
    week?: number;
    order?: number;
    title?: string;
  },
  b: {
    id?: string;
    templateKey?: string;
    isCustom?: boolean;
    month?: number;
    week?: number;
    order?: number;
    title?: string;
  }
): boolean {
  // 1. Comparação direta por ID
  if (a.id && b.id) {
    if (a.id === b.id) return true;
    if (a.id.startsWith(b.id) || b.id.startsWith(a.id)) return true;
  }

  // 2. Comparação por templateKey (se ambas tiverem correspondência no template)
  const keyA = getTaskTemplateKey(a);
  const keyB = getTaskTemplateKey(b);
  if (keyA && keyB && keyA === keyB) {
    return true;
  }

  return false;
}

/**
 * Mescla de forma aditiva e inteligente tarefas do servidor e tarefas locais:
 * - A chave canônica é o templateKey (para itens do template) ou o ID (para customizados).
 * - Uma aula renomeada pelo usuário NUNCA duplica.
 * - Respeita a lista de deletedTemplateKeys: aulas excluídas pelo usuário NUNCA são recriadas.
 * - Itens locais não sincronizados permanecem; itens do servidor entram; nenhum item some.
 */
export function mergeTasksSafely(
  serverTasks: StudyTask[] | null | undefined,
  localTasks: StudyTask[] | null | undefined,
  deletedTemplateKeys?: Set<string> | string[]
): StudyTask[] {
  const result: StudyTask[] = [];
  const safeLocal = Array.isArray(localTasks) ? localTasks : [];
  const safeServer = Array.isArray(serverTasks) ? serverTasks : [];

  const deletedSet = new Set<string>(
    Array.isArray(deletedTemplateKeys) ? deletedTemplateKeys : deletedTemplateKeys || []
  );

  // 1. Processa tarefas locais (mantendo edições locais)
  for (const local of safeLocal) {
    const localTemplateKey = getTaskTemplateKey(local);

    // Se o usuário excluiu essa aula do template, não adiciona
    if (localTemplateKey && deletedSet.has(localTemplateKey)) {
      continue;
    }

    const matchingServer = safeServer.find((s) => isSameTask(s, local));

    if (matchingServer) {
      const localTime = (local as any).updatedAt
        ? new Date((local as any).updatedAt).getTime()
        : local.completedAt
        ? new Date(local.completedAt).getTime()
        : 0;

      const serverTime = (matchingServer as any).updatedAt
        ? new Date((matchingServer as any).updatedAt).getTime()
        : matchingServer.completedAt
        ? new Date(matchingServer.completedAt).getTime()
        : 0;

      // Se o usuário editou localmente e o servidor não tem uma edição estritamente mais recente, preserva o local
      const keepLocal = local.userEdited && serverTime <= localTime;

      if (!keepLocal && serverTime > localTime) {
        result.push({
          ...local,
          ...matchingServer,
          id: matchingServer.id || local.id,
          templateKey: localTemplateKey || getTaskTemplateKey(matchingServer) || undefined,
          link: matchingServer.link || local.link,
          notes: matchingServer.notes || local.notes,
          subtasks:
            matchingServer.subtasks && matchingServer.subtasks.length > 0
              ? matchingServer.subtasks
              : local.subtasks,
        });
      } else {
        result.push({
          ...matchingServer,
          ...local,
          id: matchingServer.id || local.id,
          templateKey: localTemplateKey || getTaskTemplateKey(matchingServer) || undefined,
        });
      }
    } else {
      // Existe apenas localmente (ex: edição pendente de envio ou offline)
      result.push({
        ...local,
        templateKey: localTemplateKey || undefined,
      });
    }
  }

  // 2. Adiciona tarefas do servidor que não estavam no local
  for (const srv of safeServer) {
    const srvTemplateKey = getTaskTemplateKey(srv);

    if (srvTemplateKey && deletedSet.has(srvTemplateKey)) {
      continue;
    }

    const alreadyProcessed = result.some((r) => isSameTask(r, srv));
    if (!alreadyProcessed) {
      result.push({
        ...srv,
        templateKey: srvTemplateKey || undefined,
      });
    }
  }

  // 3. Completa aditivamente com as aulas padrão do template APENAS se faltarem
  // E desde que NÃO estejam na lista de deletedTemplateKeys
  for (const tmpl of INITIAL_TASKS_SEED) {
    const tmplKey = tmpl.id;

    // Se o usuário excluiu expressamente essa aula do template, NUNCA recriar!
    if (deletedSet.has(tmplKey)) {
      continue;
    }

    const alreadyPresent = result.some((r) => isSameTask(r, tmpl));
    if (!alreadyPresent) {
      result.push({
        ...tmpl,
        templateKey: tmplKey,
        status: "pending",
        spentHours: 0,
      });
    }
  }

  // Ordena por mês e por ordem original
  return result.sort((a, b) => {
    if (a.month !== b.month) return a.month - b.month;
    return (a.order ?? 0) - (b.order ?? 0);
  });
}

/**
 * Mescla módulos de meses de forma segura e aditiva.
 * REGRA ABSOLUTA: A chave de mesclagem é o número do mês (1 a 6), NUNCA o título.
 * Um Mês 1 renomeado pelo usuário jamais gerará um segundo Mês 1 e jamais será sobrescrito.
 */
export function mergeMonthsSafely(
  serverMonths: MonthModule[] | null | undefined,
  localMonths: MonthModule[] | null | undefined
): MonthModule[] {
  const safeLocal = Array.isArray(localMonths) ? localMonths : [];
  const safeServer = Array.isArray(serverMonths) ? serverMonths : [];

  // Reúne todos os números de meses únicos existentes
  const allMonthNumbers = Array.from(
    new Set([
      1, 2, 3, 4, 5, 6,
      ...safeServer.map((m) => m.month),
      ...safeLocal.map((m) => m.month),
    ])
  ).sort((a, b) => a - b);

  const result: MonthModule[] = [];

  for (const m of allMonthNumbers) {
    const srv = safeServer.find((x) => x.month === m);
    const loc = safeLocal.find((x) => x.month === m);
    const tmpl = DEFAULT_MONTH_MODULES.find((x) => x.month === m);

    // Prioridade estrita por número do mês:
    // 1. Servidor com userEdited: true
    // 2. Local com userEdited: true
    // 3. Servidor existente
    // 4. Local existente
    // 5. Template padrão
    if (srv && srv.userEdited) {
      result.push(srv);
    } else if (loc && loc.userEdited) {
      result.push(loc);
    } else if (srv) {
      result.push(srv);
    } else if (loc) {
      result.push(loc);
    } else if (tmpl) {
      result.push(tmpl);
    }
  }

  return result;
}
