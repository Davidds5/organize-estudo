import { z } from "zod";

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Nome deve ter pelo menos 2 caracteres").max(60),
  displayName: z
    .string()
    .trim()
    .min(2, "Apelido deve ter pelo menos 2 caracteres")
    .max(30, "Apelido deve ter no máximo 30 caracteres"),
  email: z.string().trim().email("E-mail inválido").toLowerCase(),
  password: z.string().min(8, "Senha deve ter pelo menos 8 caracteres").max(100),
  startTemplate: z.enum(["standard", "empty"]).default("standard"),
  timezone: z.string().default("America/Sao_Paulo"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("E-mail inválido").toLowerCase(),
  password: z.string().min(1, "Informe a senha"),
});

export const profileUpdateSchema = z.object({
  displayName: z.string().trim().min(2).max(30).optional(),
  timezone: z.string().optional(),
  showInRanking: z.boolean().optional(),
  targetDays: z.number().int().min(1).max(1000).optional(),
  baseDays: z.number().int().min(0).max(1000).optional(),
});

export const studyRecordSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data deve estar no formato AAAA-MM-DD"),
  hours: z
    .number()
    .min(0.1, "Mínimo de 0.1 hora (6 minutos)")
    .max(12, "Máximo de 12 horas por registro"),
  dayType: z.enum(["trabalho", "folga"]),
  topics: z.array(z.string().trim().min(1)).min(1, "Informe pelo menos um tópico"),
  rating: z.number().int().min(1).max(10).optional().nullable(),
  notes: z.string().max(3000).optional().nullable(),
  taskId: z.string().optional().nullable(),
  taskTitle: z.string().optional().nullable(),
});

export const subtaskSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1, "Título da subtarefa é obrigatório").max(200),
  completed: z.boolean().default(false),
});

export const studyTaskSchema = z.object({
  month: z.number().int().min(1).max(12),
  week: z.number().int().min(1).max(52),
  category: z.string().trim().min(1),
  title: z.string().trim().min(1, "Título é obrigatório").max(200),
  description: z.string().max(2000).optional().nullable(),
  status: z.enum(["pending", "in_progress", "completed"]).default("pending"),
  order: z.number().int().default(0),
  estimatedHours: z.number().min(0).max(100).default(2.0),
  spentHours: z.number().min(0).max(100).default(0),
  link: z.string().url("Link inválido").or(z.literal("")).optional().nullable(),
  notes: z.string().max(3000).optional().nullable(),
  subtasks: z.array(subtaskSchema).optional().default([]),
});

export const studyMonthSchema = z.object({
  month: z.number().int().min(1).max(12),
  title: z.string().trim().min(1).max(150),
  subtitle: z.string().max(250).optional().nullable(),
  weeks: z.string().max(100).optional().nullable(),
  focus: z.string().max(2000).optional().nullable(),
  milestone: z.string().max(2000).optional().nullable(),
});

export const localMigrationSchema = z.object({
  records: z.array(
    z.object({
      id: z.string().optional(),
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      hours: z.number().min(0.1).max(12),
      topics: z.array(z.string()),
      dayType: z.string(),
      rating: z.number().optional().nullable(),
      notes: z.string().optional().nullable(),
      taskId: z.string().optional().nullable(),
      taskTitle: z.string().optional().nullable(),
    })
  ),
  tasks: z.array(
    z.object({
      id: z.string().optional(),
      month: z.number().int(),
      week: z.number().int(),
      category: z.string(),
      title: z.string(),
      description: z.string().optional().nullable(),
      status: z.string(),
      order: z.number().int().optional(),
      estimatedHours: z.number().optional(),
      spentHours: z.number().optional(),
      link: z.string().optional().nullable(),
      notes: z.string().optional().nullable(),
      isCustom: z.boolean().optional(),
      subtasks: z
        .array(
          z.object({
            id: z.string().optional(),
            title: z.string(),
            completed: z.boolean(),
          })
        )
        .optional(),
    })
  ).optional(),
  months: z.array(
    z.object({
      month: z.number().int(),
      title: z.string(),
      subtitle: z.string().optional().nullable(),
      weeks: z.string().optional().nullable(),
      focus: z.string().optional().nullable(),
      milestone: z.string().optional().nullable(),
    })
  ).optional(),
});

