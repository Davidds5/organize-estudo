import { prisma } from "../src/lib/prisma";

async function main() {
  console.log("Aplicando colunas aditivas no banco...");
  await prisma.$executeRawUnsafe(`ALTER TABLE "study_records" ADD COLUMN IF NOT EXISTS "source" TEXT NOT NULL DEFAULT 'manual';`);
  await prisma.$executeRawUnsafe(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "signupRef" TEXT;`);
  console.log("Colunas aditivas aplicadas com sucesso!");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Erro ao aplicar colunas:", err);
    process.exit(1);
  });

