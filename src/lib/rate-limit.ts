import { prisma } from "@/lib/prisma";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

// In-memory fallback store
interface MemoryRecord {
  count: number;
  resetAt: number;
}
const memoryStore = new Map<string, MemoryRecord>();
const demoMemoryStore = new Map<string, MemoryRecord>();
let nextDemoCleanup = 0;

// Upstash Redis client singleton (se configurado nas variáveis de ambiente da Vercel)
let upstashRatelimit: Ratelimit | null = null;
if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
  try {
    const redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });
    upstashRatelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(10, "60 s"),
      prefix: "organize_estudo_rl",
    });
  } catch (e) {
    console.error("Falha ao inicializar Upstash Ratelimit:", e);
  }
}

function memoryRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  store = memoryStore
): RateLimitResult {
  const now = Date.now();
  const record = store.get(key);

  if (!record || record.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }

  if (record.count >= limit) {
    const retryAfterSeconds = Math.max(1, Math.ceil((record.resetAt - now) / 1000));
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  record.count += 1;
  return {
    allowed: true,
    remaining: limit - record.count,
    retryAfterSeconds: 0,
  };
}

/**
 * Rate Limiter Distribuído para Serverless (Vercel + Neon / Upstash)
 * 1. Prioriza Upstash Redis se UPSTASH_REDIS_REST_URL estiver configurada.
 * 2. Utiliza tabela compartilhada no PostgreSQL (Neon) para persistência entre lambdas Vercel.
 * 3. Em desenvolvimento local, permite fallback em memória.
 * 4. Em produção, se o armazenamento compartilhado falhar, falha fechado (bloqueia) com erro claro.
 */
export async function checkRateLimit(
  key: string,
  limit: number = 10,
  windowMs: number = 60 * 1000,
  options?: { skipPostgres: boolean }
): Promise<RateLimitResult> {
  // 1. Se Upstash Redis estiver configurado
  if (upstashRatelimit) {
    try {
      const res = await upstashRatelimit.limit(key);
      const retryAfterSeconds = res.reset
        ? Math.max(1, Math.ceil((res.reset - Date.now()) / 1000))
        : 1;
      return {
        allowed: res.success,
        remaining: res.remaining,
        retryAfterSeconds: res.success ? 0 : retryAfterSeconds,
      };
    } catch (err) {
      console.error("Erro no Upstash Redis:", err);
    }
  }

  if (options?.skipPostgres) {
    const now = Date.now();
    if (now >= nextDemoCleanup) {
      for (const [bucketKey, record] of demoMemoryStore) {
        if (record.resetAt <= now) demoMemoryStore.delete(bucketKey);
      }
      nextDemoCleanup = now + windowMs;
    }
    if (!demoMemoryStore.has(key) && demoMemoryStore.size >= 10_000) {
      return { allowed: false, remaining: 0, retryAfterSeconds: 60 };
    }
    return memoryRateLimit(key, limit, windowMs, demoMemoryStore);
  }

  // 2. Armazenamento compartilhado no PostgreSQL (Neon)
  try {
    const now = new Date();
    const bucket = await prisma.rateLimitBucket.findUnique({
      where: { key },
    });

    // Limpeza oportunista assíncrona (1 em cada 20 requisições ~5%) para evitar inchaço da tabela
    if (Math.random() < 0.05) {
      prisma.rateLimitBucket.deleteMany({
        where: { expiresAt: { lt: now } }
      }).catch((e) => console.warn("Aviso ao expurgar rateLimitBucket expirados:", e));
    }

    if (!bucket || bucket.expiresAt <= now) {
      const expiresAt = new Date(now.getTime() + windowMs);
      await prisma.rateLimitBucket.upsert({
        where: { key },
        create: { key, count: 1, expiresAt },
        update: { count: 1, expiresAt },
      });
      return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0 };
    }

    if (bucket.count >= limit) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((bucket.expiresAt.getTime() - now.getTime()) / 1000)
      );
      return { allowed: false, remaining: 0, retryAfterSeconds };
    }

    const updated = await prisma.rateLimitBucket.update({
      where: { key },
      data: { count: { increment: 1 } },
    });

    return {
      allowed: true,
      remaining: Math.max(0, limit - updated.count),
      retryAfterSeconds: 0,
    };
  } catch (dbErr) {
    // 3. Fallback em memória apenas em ambiente de desenvolvimento / testes
    if (process.env.NODE_ENV !== "production") {
      return memoryRateLimit(key, limit, windowMs);
    }

    // 4. Em produção, falha fechado protegendo a infraestrutura
    console.error("FATAL SEGURANÇA: Rate limiter compartilhado indisponível em produção:", dbErr);
    return { allowed: false, remaining: 0, retryAfterSeconds: 60 };
  }
}
