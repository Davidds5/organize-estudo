import { z } from "zod";

/**
 * Schema seguro para validação de URLs externas (Prevenção de XSS - SEC-03)
 * Bloqueia protocolos perigosos como javascript:, data:, vbscript:, file:
 * Apenas protocolos http: e https: são permitidos.
 */
export const safeUrlSchema = z
  .string()
  .trim()
  .max(2048, "URL muito longa (máximo 2048 caracteres)")
  .refine(
    (val) => {
      if (!val || val === "") return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "A URL deve iniciar obrigatoriamente com http:// ou https://" }
  );

export const safeUrlOptionalSchema = z
  .string()
  .trim()
  .max(2048, "URL muito longa (máximo 2048 caracteres)")
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "A URL deve iniciar obrigatoriamente com http:// ou https://" }
  )
  .or(z.literal(""))
  .optional()
  .nullable();

export const ALLOWED_SIGNUP_REFS = [
  "youtube",
  "share",
  "ranking",
  "tiktok",
  "instagram",
] as const;

export type SignupRef = (typeof ALLOWED_SIGNUP_REFS)[number];

export function sanitizeSignupRef(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const clean = raw.trim().toLowerCase().slice(0, 30);
  return (ALLOWED_SIGNUP_REFS as readonly string[]).includes(clean) ? clean : null;
}

export const signupSchema = z
  .object({
    name: z.string().trim().min(2, "Nome deve ter pelo menos 2 caracteres").max(60),
    displayName: z
      .string()
      .trim()
      .min(2, "Apelido deve ter pelo menos 2 caracteres")
      .max(30, "Apelido deve ter no máximo 30 caracteres"),
    email: z.string().trim().email("E-mail inválido").toLowerCase(),
    password: z.string().min(8, "Senha deve ter pelo menos 8 caracteres").max(72, "Senha não pode exceder 72 bytes"),
    startTemplate: z.enum(["standard", "empty"]).default("standard"),
    timezone: z.string().default("America/Sao_Paulo"),
    showInRanking: z.boolean().optional().default(false),
    ref: z
      .string()
      .trim()
      .max(30, "Origem do convite inválida")
      .toLowerCase()
      .optional()
      .nullable()
      .transform(sanitizeSignupRef),
    acceptedTerms: z.literal(true, {
      message: "É obrigatório aceitar os Termos de Uso e a Política de Privacidade para prosseguir.",
    }),
  })
  .strict();

export const loginSchema = z
  .object({
    email: z.string().trim().email("E-mail inválido").toLowerCase(),
    password: z.string().min(1, "Informe a senha").max(72),
  })
  .strict();

export const forgotPasswordSchema = z
  .object({
    email: z.string().trim().email("E-mail inválido").toLowerCase(),
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    token: z.string().min(32, "Token de recuperação inválido"),
    newPassword: z.string().min(8, "A nova senha deve ter pelo menos 8 caracteres").max(72, "Senha não pode exceder 72 bytes"),
  })
  .strict();

export const profileUpdateSchema = z
  .object({
    displayName: z.string().trim().min(2).max(30).optional(),
    timezone: z.string().max(50).optional(),
    showInRanking: z.boolean().optional(),
    targetDays: z.number().int().min(1).max(1000).optional(),
    baseDays: z.number().int().min(0).max(1000).optional(),
  })
  .strict(); // SEC-10: Impede mass assignment de campos não autorizados (ex: role, status, passwordHash)

export const studyRecordSchema = z
  .object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data deve estar no formato AAAA-MM-DD"),
    hours: z
      .number()
      .min(0.01, "Mínimo de 0.01 hora (1 minuto)")
      .max(12, "Máximo de 12 horas por registro"),
    dayType: z.enum(["trabalho", "folga"]),
    topics: z
      .array(z.string().trim().min(1).max(150))
      .min(1, "Informe pelo menos um tópico")
      .max(30, "Máximo de 30 tópicos por registro"),
    rating: z.number().int().min(1).max(10).optional().nullable(),
    notes: z.string().max(3000).optional().nullable(),
    taskId: z.string().max(100).optional().nullable(),
    taskTitle: z.string().max(200).optional().nullable(),
    source: z.enum(["pomodoro", "manual"]).optional().default("manual"),
  })
  .strict();

export const subtaskSchema = z
  .object({
    id: z.string().max(100).optional(),
    title: z.string().trim().min(1, "Título da subtarefa é obrigatório").max(200),
    completed: z.boolean().default(false),
  })
  .strict();

export const studyTaskSchema = z
  .object({
    month: z.number().int().min(1).max(12),
    week: z.number().int().min(1).max(52),
    category: z.string().trim().min(1).max(100),
    title: z.string().trim().min(1, "Título é obrigatório").max(200),
    description: z.string().max(2000).optional().nullable(),
    status: z.enum(["pending", "in_progress", "completed"]).default("pending"),
    order: z.number().int().default(0),
    estimatedHours: z.number().min(0).max(100).default(2.0),
    spentHours: z.number().min(0).max(100).default(0),
    link: safeUrlOptionalSchema, // SEC-03: Prevenção contra javascript: XSS
    notes: z.string().max(3000).optional().nullable(),
    subtasks: z.array(subtaskSchema).max(50, "Máximo de 50 subtarefas por aula").optional().default([]),
    isCustom: z.boolean().optional(),
    userEdited: z.boolean().optional(),
    templateKey: z.string().max(100).optional().nullable(),
  })
  .strict();

export const studyMonthSchema = z
  .object({
    month: z.number().int().min(1).max(24),
    title: z.string().trim().min(1).max(150),
    subtitle: z.string().max(250).optional().nullable(),
    weeks: z.string().max(100).optional().nullable(),
    focus: z.string().max(2000).optional().nullable(),
    milestone: z.string().max(2000).optional().nullable(),
  })
  .strict();

export const deleteMonthSchema = z
  .object({
    month: z.number().int().min(1).max(24),
    moveToMonth: z.number().int().min(1).max(24).optional().nullable(),
  })
  .strict();

export const batchTaskActionSchema = z
  .object({
    taskIds: z.array(z.string().min(1)).min(1).max(200),
    action: z.enum(["delete", "move", "complete", "incomplete"]),
    targetMonth: z.number().int().min(1).max(24).optional().nullable(),
  })
  .strict();

export const reorderSchema = z
  .object({
    items: z
      .array(
        z.object({
          id: z.string().min(1).max(100),
          order: z.number().int(),
        })
      )
      .max(200, "Máximo de 200 itens por operação de reordenação"), // SEC-08: Limite contra DoS
  })
  .strict();

export const localMigrationSchema = z
  .object({
    records: z
      .array(
        z.object({
          id: z.string().max(100).optional(),
          date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          hours: z.number().min(0.1).max(12),
          topics: z.array(z.string().max(150)).max(30),
          dayType: z.string().max(20),
          rating: z.number().optional().nullable(),
          notes: z.string().max(3000).optional().nullable(),
          taskId: z.string().max(100).optional().nullable(),
          taskTitle: z.string().max(200).optional().nullable(),
        })
      )
      .max(2000, "Máximo de 2000 registros na migração"), // SEC-08: Limite de array
    tasks: z
      .array(
        z.object({
          id: z.string().max(100).optional(),
          month: z.number().int().min(1).max(12),
          week: z.number().int().min(1).max(52),
          category: z.string().max(100),
          title: z.string().max(200),
          description: z.string().max(2000).optional().nullable(),
          status: z.string().max(50),
          order: z.number().int().optional(),
          estimatedHours: z.number().optional(),
          spentHours: z.number().optional(),
          link: safeUrlOptionalSchema, // SEC-03: Prevenção contra javascript: XSS
          notes: z.string().max(3000).optional().nullable(),
          isCustom: z.boolean().optional(),
          subtasks: z
            .array(
              z.object({
                id: z.string().max(100).optional(),
                title: z.string().max(200),
                completed: z.boolean(),
              })
            )
            .max(50)
            .optional(),
        })
      )
      .max(500, "Máximo de 500 tarefas na migração")
      .optional(),
    months: z
      .array(
        z.object({
          month: z.number().int().min(1).max(12),
          title: z.string().max(150),
          subtitle: z.string().max(250).optional().nullable(),
          weeks: z.string().max(100).optional().nullable(),
          focus: z.string().max(2000).optional().nullable(),
          milestone: z.string().max(2000).optional().nullable(),
        })
      )
      .max(24, "Máximo de 24 meses")
      .optional(),
  })
  .strict();

export const planItemSchema = z
  .object({
    id: z.string().max(100).optional(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data deve estar no formato YYYY-MM-DD"),
    taskId: z.string().max(100).optional().nullable(),
    title: z.string().trim().min(1, "Título é obrigatório").max(200, "Título muito longo"),
    priority: z.enum(["alta", "media", "baixa"]).default("media"),
    plannedMinutes: z.number().int().min(5, "Mínimo de 5 minutos").max(720, "Máximo de 12 horas").default(30),
    doneMinutes: z.number().int().min(0).max(720).default(0),
    status: z.enum(["pendente", "em_andamento", "concluido", "pulado"]).default("pendente"),
    order: z.number().int().default(0),
  })
  .strict();

export const planItemUpdateSchema = z
  .object({
    id: z.string().min(1).max(100),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    taskId: z.string().max(100).optional().nullable(),
    title: z.string().trim().min(1).max(200).optional(),
    priority: z.enum(["alta", "media", "baixa"]).optional(),
    plannedMinutes: z.number().int().min(5).max(720).optional(),
    doneMinutes: z.number().int().min(0).max(720).optional(),
    status: z.enum(["pendente", "em_andamento", "concluido", "pulado"]).optional(),
    order: z.number().int().optional(),
  })
  .strict();

