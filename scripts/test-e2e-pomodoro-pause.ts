import { chromium } from "playwright";
import { prisma } from "../src/lib/prisma";
import { signSessionToken } from "../src/lib/auth";
import bcrypt from "bcryptjs";

export {};

async function main() {
  console.log("=== TESTE E2E DO POMODORO: PAUSAR E RETOMAR NO NAVEGADOR ===");
  const testEmail = `test-pomodoro-${Date.now()}@teste.local`;
  const passwordHash = await bcrypt.hash("Senha@123456", 10);

  const testUser = await prisma.user.create({
    data: {
      email: testEmail,
      name: "Pomodoro Test User",
      displayName: "Pomodoro Tester",
      passwordHash,
      role: "USER",
      baseDays: 26,
    },
  });

  const token = await signSessionToken({
    userId: testUser.id,
    email: testUser.email,
    displayName: testUser.displayName,
    role: "USER",
    tokenVersion: 1,
  });

  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await context.addCookies([
    {
      name: "auth-token",
      value: token,
      url: "http://localhost:3000",
    },
  ]);

  const page = await context.newPage();

  try {
    await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });

    // Clica na aba Pomodoro
    const pomodoroTab = page.locator('button:has-text("Pomodoro")').first();
    await pomodoroTab.click();
    await page.waitForTimeout(600);

    // Identifica display de tempo MM:SS
    const timeDisplay = page.locator('text=/^\\d{2}:\\d{2}$/').first();
    const initialText = await timeDisplay.innerText();
    console.log(`Tempo inicial no Pomodoro: ${initialText}`);

    // Clica em Iniciar Foco
    const playBtn = page.locator('button:has-text("Iniciar Foco"), button:has-text("Iniciar")').first();
    await playBtn.click();
    console.log("Timer iniciado. Aguardando 3.5 segundos...");
    await page.waitForTimeout(3500);

    const timeAfterRunning = await timeDisplay.innerText();
    console.log(`Tempo após 3.5 segundos rodando: ${timeAfterRunning}`);

    // Clica em Pausar
    const pauseBtn = page.locator('button:has-text("Pausar")').first();
    await pauseBtn.click();
    await page.waitForTimeout(600);

    const timeAfterPause = await timeDisplay.innerText();
    console.log(`Tempo imediatamente após clicar em Pausar: ${timeAfterPause}`);

    if (timeAfterPause === initialText && timeAfterRunning !== initialText) {
      console.error(`❌ BUG REPRODUZIDO: O timer reiniciou do zero (${initialText}) ao pausar!`);
      process.exit(101);
    } else {
      console.log(`✅ Tempo congelado com sucesso em: ${timeAfterPause}`);
    }
  } finally {
    await browser.close();
    await prisma.user.delete({ where: { id: testUser.id } }).catch(() => {});
  }
}

main().catch((err) => {
  if (err.processExitCode === 101) process.exit(101);
  console.error("Erro no teste E2E:", err);
  process.exit(1);
});
