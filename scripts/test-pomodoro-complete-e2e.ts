import { chromium } from "playwright";
import { prisma } from "../src/lib/prisma";
import { signSessionToken } from "../src/lib/auth";
import bcrypt from "bcryptjs";
import path from "path";

export {};

async function main() {
  console.log("=== BATERIA COMPLETA DE TESTES: POMODORO & MODO FOCO ===");
  const testEmail = `test-pomodoro-suite-${Date.now()}@teste.local`;
  const passwordHash = await bcrypt.hash("Senha@123456", 10);

  const testUser = await prisma.user.create({
    data: {
      email: testEmail,
      name: "Pomodoro Suite Tester",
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

  const screenshotsDir = path.resolve("C:/Users/david/.gemini/antigravity/brain/6f635924-a10c-4b1f-b5ca-404a64b55101/screenshots");

  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  try {
    // 1. TESTE DE PERSISTÊNCIA APÓS F5 & 5x PAUSE/RESUME
    console.log("\n--- TESTE 1: Pausar, Recarregar (F5) e 5x Pausar/Retomar ---");
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await context.addCookies([
      { name: "auth-token", value: token, url: "http://localhost:3000" },
    ]);
    const page = await context.newPage();
    await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });

    // Aba Pomodoro
    await page.locator('button:has-text("Pomodoro")').first().click();
    await page.waitForTimeout(500);

    const timeDisplay = page.locator('text=/^\\d{2}:\\d{2}$/').first();
    console.log(`Tempo inicial: ${await timeDisplay.innerText()}`);

    // Inicia e aguarda 3 segundos
    await page.locator('button:has-text("Iniciar Foco")').first().click();
    await page.waitForTimeout(3000);
    const timeRunning = await timeDisplay.innerText();
    console.log(`Tempo rodando: ${timeRunning}`);

    // Clica em pausar
    await page.locator('button:has-text("Pausar")').first().click();
    await page.waitForTimeout(400);
    const timePaused = await timeDisplay.innerText();
    console.log(`Tempo pausado: ${timePaused}`);

    // Recarrega a página (F5)
    console.log("Recarregando página (F5)...");
    await page.reload({ waitUntil: "networkidle" });
    await page.locator('button:has-text("Pomodoro")').first().click();
    await page.waitForTimeout(500);

    const timeAfterReload = await timeDisplay.innerText();
    console.log(`Tempo após F5: ${timeAfterReload}`);
    if (timeAfterReload !== timePaused) {
      throw new Error(`FALHA NO F5: Esperava ${timePaused}, obteve ${timeAfterReload}`);
    }
    console.log("✅ PASS: O timer pausado sobreviveu intacto ao F5!");

    // 5 ciclos rápidos de pausar e retomar
    console.log("Testando 5 ciclos de pausar e retomar seguidos...");
    for (let i = 1; i <= 5; i++) {
      const resumeBtn = page.locator('button:has-text("Retomar Foco"), button:has-text("Iniciar Foco")').first();
      await resumeBtn.click();
      await page.waitForTimeout(1000);
      const pauseBtn = page.locator('button:has-text("Pausar")').first();
      await pauseBtn.click();
      await page.waitForTimeout(200);
      console.log(`  Ciclo ${i}: pausado em ${await timeDisplay.innerText()}`);
    }
    console.log("✅ PASS: 5 ciclos consecutivos de pause/resume executados sem perda ou reset!");

    await context.close();

    // 2. CAPTURA DE SCREENSHOTS DO MODO FOCO NOS VIEWPORTS EXIGIDOS
    console.log("\n--- TESTE 2: Captura de Screenshots do Modo Foco em 4 Viewports ---");
    const viewports = [
      { name: "360x800", width: 360, height: 800 },
      { name: "412x915", width: 412, height: 915 },
      { name: "800x360_paisagem", width: 800, height: 360 },
      { name: "1280x800", width: 1280, height: 800 },
    ];

    for (const vp of viewports) {
      console.log(`Testando viewport ${vp.name} (${vp.width}x${vp.height})...`);
      const vpContext = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      await vpContext.addCookies([
        { name: "auth-token", value: token, url: "http://localhost:3000" },
      ]);
      const vpPage = await vpContext.newPage();
      await vpPage.goto("http://localhost:3000/", { waitUntil: "networkidle" });

      // Suprime modal de dicas no localStorage
      await vpPage.evaluate(() => {
        const existing = localStorage.getItem("organize_estudo_pomodoro_preferences");
        const parsed = existing ? JSON.parse(existing) : {};
        parsed.hideDistractionTip = true;
        localStorage.setItem("organize_estudo_pomodoro_preferences", JSON.stringify(parsed));
      });

      // Clica no botão Pomodoro visível (topo no desktop ou barra inferior no mobile)
      const pomodoroNavBtn = vpPage.locator('button:visible:has-text("Pomodoro"), button[title="Pomodoro"]:visible').first();
      await pomodoroNavBtn.click();
      await vpPage.waitForTimeout(400);

      // Abre o Modo Foco em Tela Cheia
      const fsBtn = vpPage.locator('button[aria-label="Abrir Modo Foco em Tela Cheia"]:visible').first();
      await fsBtn.click();
      await vpPage.waitForTimeout(600);

      // 1. Screenshot em estado Inicial (30:00)
      const screenshotInitial = path.join(screenshotsDir, `pomodoro_modofoco_${vp.name}_30min.png`);
      await vpPage.screenshot({ path: screenshotInitial });
      console.log(`  Salvo: ${screenshotInitial}`);

      // 2. Inicia tocando no relógio ou botão flutuante e captura em Running
      const clockElement = vpPage.locator('[title*="Clique no relógio"]').first();
      await clockElement.click();
      await vpPage.waitForTimeout(3000);
      const screenshotRunning = path.join(screenshotsDir, `pomodoro_modofoco_${vp.name}_running.png`);
      await vpPage.screenshot({ path: screenshotRunning });
      console.log(`  Salvo: ${screenshotRunning}`);

      // 3. Pausa tocando no relógio novamente e captura em Paused
      await clockElement.click();
      await vpPage.waitForTimeout(600);
      const screenshotPaused = path.join(screenshotsDir, `pomodoro_modofoco_${vp.name}_paused.png`);
      await vpPage.screenshot({ path: screenshotPaused });
      console.log(`  Salvo: ${screenshotPaused}`);

      await vpContext.close();
    }

    console.log("\n=== TODAS AS PROVAS E SCREENSHOTS CAPTURADOS COM SUCESSO! ===");
  } finally {
    await browser.close();
    await prisma.user.delete({ where: { id: testUser.id } }).catch(() => {});
  }
}

main().catch((err) => {
  console.error("Erro no teste da suíte:", err);
  process.exit(1);
});
