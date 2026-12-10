import { chromium } from "playwright";
import { prisma } from "../src/lib/prisma";
import { signSessionToken } from "../src/lib/auth";
import path from "path";
import fs from "fs";

async function main() {
  const user = await prisma.user.findUnique({
    where: { email: process.env.TEST_EMAIL ?? 'demo@example.com' },
  });

  if (!user) {
    throw new Error("Usuário não encontrado");
  }

  const token = await signSessionToken({
    userId: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    tokenVersion: user.tokenVersion ?? 1,
  });

  const artifactsDir = path.resolve("C:/Users/david/.gemini/antigravity/brain/6f635924-a10c-4b1f-b5ca-404a64b55101");
  const screenshotsDir = path.join(artifactsDir, "screenshots");
  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  }

  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  try {
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
    });
    await ctx.addCookies([
      { name: "auth-token", value: token, domain: "organize-estudo.vercel.app", path: "/", secure: true, sameSite: "Lax" },
    ]);

    const page = await ctx.newPage();
    console.log("Navegando para https://organize-estudo.vercel.app/...");
    await page.goto("https://organize-estudo.vercel.app/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(3000);
    console.log("URL atual:", page.url());

    // 1. Cronograma
    console.log("1. Capturando Cronograma...");
    await page.locator('header button[title="Cronograma"]').first().click();
    await page.waitForTimeout(1000);
    const cronoPath = path.join(screenshotsDir, "cronograma_detalhes_prod.png");
    const cronoRoot = path.join(artifactsDir, "cronograma_detalhes_prod.png");
    await page.screenshot({ path: cronoPath });
    fs.copyFileSync(cronoPath, cronoRoot);
    console.log("✔ Cronograma salvo");

    // 2. Pomodoro
    console.log("2. Capturando Pomodoro...");
    await page.locator('header button[title="Pomodoro"]').first().click();
    await page.waitForTimeout(1000);
    const pomoPath = path.join(screenshotsDir, "pomodoro_detalhes_prod.png");
    const pomoRoot = path.join(artifactsDir, "pomodoro_detalhes_prod.png");
    await page.screenshot({ path: pomoPath });
    fs.copyFileSync(pomoPath, pomoRoot);
    console.log("✔ Pomodoro salvo");

    // 3. Progresso
    console.log("3. Capturando Progresso...");
    await page.locator('header button[title="Progresso"]').first().click();
    await page.waitForTimeout(1000);
    const progPath = path.join(screenshotsDir, "progresso_detalhes_prod.png");
    const progRoot = path.join(artifactsDir, "progresso_detalhes_prod.png");
    await page.screenshot({ path: progPath });
    fs.copyFileSync(progPath, progRoot);
    console.log("✔ Progresso salvo");

    // 4. Agenda
    console.log("4. Capturando Agenda...");
    await page.locator('header button[title="Agenda"]').first().click();
    await page.waitForTimeout(1000);
    const agendaPath = path.join(screenshotsDir, "agenda_detalhes_prod.png");
    const agendaRoot = path.join(artifactsDir, "agenda_detalhes_prod.png");
    await page.screenshot({ path: agendaPath });
    fs.copyFileSync(agendaPath, agendaRoot);
    console.log("✔ Agenda salva");

    console.log("Todas as 4 telas capturadas com sucesso!");
  } finally {
    await browser.close();
    await prisma.$disconnect();
  }
}

main().catch(console.error);
