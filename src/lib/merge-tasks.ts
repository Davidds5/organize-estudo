import type { StudyTask, MonthModule } from "@/types";
import { INITIAL_TASKS_SEED, DEFAULT_MONTH_MODULES } from "@/lib/storage";

function normalizeTitle(title: string): string {
  return (title || "").trim().toLowerCase();
}

/**
 * Verifica se duas tarefas representam o mesmo item (por id ou título normalizado).
 */
export function isSameTask(a: Partial<StudyTask>, b: Partial<StudyTask>): boolean {
  if (a.id && b.id) {
    if (a.id === b.id) return true;
    if (a.id.startsWith(b.id) || b.id.startsWith(a.id)) return true;
  }
  if (a.title && b.title) {
    if (normalizeTitle(a.title) === normalizeTitle(b.title)) return true;
  }
  return false;
}

/**
 * Mescla de forma aditiva e inteligente tarefas do servidor e tarefas locais:
 * - Nenhum item some (nem do servidor, nem do local).
 * - Se houver colisão, prioriza a versão com updatedAt mais recente (ou servidor se datas iguais).
 * - Completa tarefas do template se faltarem itens, sem tocar em userEdited e sem duplicar.
 */
export function mergeTasksSafely(
  serverTasks: StudyTask[] | null | undefined,
  localTasks: StudyTask[] | null | undefined
): StudyTask[] {
  const result: StudyTask[] = [];
  const processedKeys = new Set<string>();

  const safeLocal = Array.isArray(localTasks) ? localTasks : [];
  const safeServer = Array.isArray(serverTasks) ? serverTasks : [];

  // 1. Processa tarefas locais
  for (const local of safeLocal) {
    const key = normalizeTitle(local.title) || local.id;
    // Busca se existe correspondente no servidor
    const matchingServer = safeServer.find((s) => isSameTask(s, local));

    if (matchingServer) {
      // Compara updatedAt se disponível
      const localTime = local.completedAt ? new Date(local.completedAt).getTime() : 0;
      const serverTime = matchingServer.completedAt ? new Date(matchingServer.completedAt).getTime() : 0;

      // Se servidor tiver atualização mais recente ou igual, mescla com dados do servidor
      if (serverTime >= localTime) {
        result.push({
          ...local,
          ...matchingServer,
          id: matchingServer.id || local.id,
          // Preserva anotações ou links locais se o servidor não tiver
          link: matchingServer.link || local.link,
          notes: matchingServer.notes || local.notes,
          subtasks: matchingServer.subtasks && matchingServer.subtasks.length > 0
            ? matchingServer.subtasks
            : local.subtasks,
        });
      } else {
        result.push(local);
      }
    } else {
      // Existe apenas localmente (ex: edição pendente ou tarefa do template ainda não sincronizada)
      result.push(local);
    }
    processedKeys.add(key);
  }

  // 2. Adiciona tarefas do servidor que não estavam no local
  for (const srv of safeServer) {
    const key = normalizeTitle(srv.title) || srv.id;
    const alreadyProcessed = result.some((r) => isSameTask(r, srv));
    if (!alreadyProcessed) {
      result.push(srv);
      processedKeys.add(key);
    }
  }

  // 3. Se a lista total for menor que as 30 do template (conta inicial / parcial),
  // completa aditivamente com as aulas padrão faltantes
  for (const tmpl of INITIAL_TASKS_SEED) {
    const alreadyPresent = result.some((r) => isSameTask(r, tmpl));
    if (!alreadyPresent) {
      result.push({
        ...tmpl,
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
 */
export function mergeMonthsSafely(
  serverMonths: MonthModule[] | null | undefined,
  localMonths: MonthModule[] | null | undefined
): MonthModule[] {
  const result: MonthModule[] = [];
  const safeLocal = Array.isArray(localMonths) ? localMonths : [];
  const safeServer = Array.isArray(serverMonths) ? serverMonths : [];

  for (let m = 1; m <= 6; m++) {
    const srv = safeServer.find((x) => x.month === m);
    const loc = safeLocal.find((x) => x.month === m);
    const tmpl = DEFAULT_MONTH_MODULES.find((x) => x.month === m);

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

  return result.sort((a, b) => a.month - b.month);
}
