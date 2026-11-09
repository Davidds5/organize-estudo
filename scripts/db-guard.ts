/**
 * Trava de Segurança Crítica para Banco de Dados (AGENTS.md)
 * 
 * Regra: Scripts de teste, benchmarks, baterias E2E e scripts destrutivos
 * NUNCA podem rodar no banco de dados de produção (ep-frosty-grass-bdhlsqpb).
 */

export const PROD_DB_HOST = process.env.PROD_DATABASE_HOST || "ep-frosty-grass-bdhlsqpb";

export function assertSafeDatabaseUrl(dbUrl = process.env.DATABASE_URL || ""): void {
  // 1. Bloqueio absoluto se NODE_ENV for production
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "❌ ERRO CRÍTICO DE SEGURANÇA: Execução abortada porque NODE_ENV === 'production'!"
    );
  }

  // 2. Bloqueio se a URL apontar para o host de produção do Neon
  if (dbUrl.includes(PROD_DB_HOST)) {
    // 3. Exige explicitamente a variável ALLOW_PROD_RESET="true" (que NUNCA deve existir na Vercel ou .env normal)
    if (process.env.ALLOW_PROD_RESET !== "true") {
      throw new Error(
        `🚨 BLOQUEIO CRÍTICO DE SEGURANÇA (AGENTS.md):\n` +
        `A DATABASE_URL aponta para o host de PRODUÇÃO (${PROD_DB_HOST})!\n` +
        `Scripts destrutivos ou de teste NUNCA podem rodar no banco de produção.\n` +
        `Para testes, aponte para o branch de desenvolvimento (ep-dark-sun-bd2zxqmh / TEST_DATABASE_URL)\n` +
        `ou defina explicitamente ALLOW_PROD_RESET="true" caso esteja autorizado.`
      );
    }
  }
}

export function getSafeTestDatabaseUrl(): string {
  const testUrl = process.env.TEST_DATABASE_URL || process.env.TEST_DATABASE_URL_UNPOOLED;
  if (!testUrl) {
    throw new Error(
      "❌ TEST_DATABASE_URL não configurada no ambiente. Configure o branch dev/test do Neon."
    );
  }
  return testUrl;
}

