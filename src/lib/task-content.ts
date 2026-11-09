/**
 * Utilitário para determinar se houve alteração de CONTEÚDO em uma aula de estudo.
 * 
 * Regra:
 * - Conteúdo = título, descrição, notas, quantidade de subtarefas ou títulos de subtarefas.
 * - Progresso = status ("pending" | "in_progress" | "completed"), spentHours, ou check de subtarefa (completed: true/false).
 * 
 * Alterações de progresso NÃO marcam userEdited = true.
 * Apenas alterações reais de conteúdo ativam a blindagem userEdited = true.
 */

export interface TaskContentComparable {
  title: string;
  description?: string | null;
  notes?: string | null;
  subtasks?: Array<{ title: string; completed?: boolean }>;
}

export interface TaskUpdatesComparable {
  title?: string;
  description?: string | null;
  notes?: string | null;
  status?: string;
  spentHours?: number;
  estimatedHours?: number;
  userEdited?: boolean;
  subtasks?: Array<{ title: string; completed?: boolean }>;
}

export function isTaskContentEdited(
  existing: TaskContentComparable,
  updates: TaskUpdatesComparable
): boolean {
  if (updates.userEdited === true) {
    return true;
  }

  // 1. Título alterado
  if (updates.title !== undefined && updates.title.trim() !== (existing.title || '').trim()) {
    return true;
  }

  // 2. Descrição alterada
  if (
    updates.description !== undefined &&
    (updates.description || '').trim() !== (existing.description || '').trim()
  ) {
    return true;
  }

  // 3. Notas alteradas
  if (
    updates.notes !== undefined &&
    (updates.notes || '').trim() !== (existing.notes || '').trim()
  ) {
    return true;
  }

  // 4. Subtarefas alteradas no conteúdo (quantidade ou texto do título)
  if (updates.subtasks !== undefined) {
    const existingSub = existing.subtasks || [];
    if (updates.subtasks.length !== existingSub.length) {
      return true;
    }
    for (let i = 0; i < updates.subtasks.length; i++) {
      const upTitle = (updates.subtasks[i].title || '').trim();
      const exTitle = (existingSub[i]?.title || '').trim();
      if (upTitle !== exTitle) {
        return true;
      }
    }
  }

  return false;
}

