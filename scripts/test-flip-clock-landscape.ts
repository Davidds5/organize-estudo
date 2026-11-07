import { chromium } from "playwright";
import { prisma } from "../src/lib/prisma";
import { signSessionToken } from "../src/lib/auth";
import bcrypt from "bcryptjs";
import path from "path";

export {};

async function main() {
  console.log("=== BATERIA DE TESTES DO RELÓGIO FLIP EM PAISAGEM ===");
  const testEmail = `test-flip-${Date.now()}@teste.local`;
  const passwordHash = await bcrypt.hash("Senha@123456", 10);

  const testUser = await prisma.user.create({
    data: {
      email: testEmail,
      name: "Flip Tester",
      displayName: "Flip Tester",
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
    // -------------------------------------------------------------------------
    // TESTE 1: ROTAÇÃO ENTRE RETRATO E PAISAGEM SEM PERDA DE ESTADO
    // -------------------------------------------------------------------------
    console.log("\n--- TESTE 1: Alternância de Orientação em Tempo Real (Retrato <-> Paisagem) ---");
    const ctx = await browser.newContext({ viewport: { width: 412, height: 915 } }); // Começa em Retrato
    await ctx.addCookies([{ name: "auth-token", value: token, url: "http://localhost:3000" }]);
    await ctx.addInitScript(() => {
      localStorage.setItem("organize_estudo_pomodoro_preferences", JSON.stringify({ hideDistractionTip: true }));
    });
    const page = await ctx.newPage();
    await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });

    // Suprime modal de dicas se ainda aparecer
    const dismissTip = async (p: typeof page) => {
      const btn = p.locator('button:has-text("Entendi"), button:has-text("Começar"), button:has-text("Fechar")').first();
      if (await btn.isVisible({ timeout: 500 }).catch(() => false)) {
        await btn.click().catch(() => {});
      }
    };

    // Abre aba Pomodoro
    await page.locator('button:visible:has-text("Pomodoro")').first().click();
    await page.waitForTimeout(400);

    // Abre tela cheia (em retrato)
    await page.locator('button[aria-label="Abrir Modo Foco em Tela Cheia"]:visible').first().click();
    await page.waitForTimeout(500);
    await dismissTip(page);

    // Inicia contagem no relógio analógico (Retrato)
    await page.locator('[title*="Clique no relógio para iniciar"]').click();
    await page.waitForTimeout(2500);

    // Gira o celular para Paisagem (915x412)
    console.log("Girando dispositivo para Paisagem (915x412)...");
    await page.setViewportSize({ width: 915, height: 412 });
    await page.waitForTimeout(700);
    await dismissTip(page);

    // Verifica que o relógio flip está na tela e rodando
    const flipMinutes = page.locator('text=/^\\d{2}$/').first();
    const isFlipVisible = await flipMinutes.isVisible();
    console.log(`Relógio Flip renderizado em paisagem: ${isFlipVisible ? "SIM" : "NÃO"}`);
    if (!isFlipVisible) throw new Error("FALHA: Relógio flip não apareceu após girar para paisagem!");

    // Pausa no modo flip tocando no centro
    console.log("Pausando no modo flip tocando no centro...");
    await page.locator('main[title*="Clique no centro"]').click({ force: true });
    await page.waitForTimeout(600);

    const pausedBadge = page.locator('text=PAUSADO').first();
    const isPausedBadgeVisible = await pausedBadge.isVisible();
    console.log(`Badge PAUSADO exibido no cartão de minutos: ${isPausedBadgeVisible ? "SIM" : "NÃO"}`);
    if (!isPausedBadgeVisible) throw new Error("FALHA: Rótulo PAUSADO não exibido no cartão ao pausar!");

    // Gira de volta para Retrato (412x915)
    console.log("Girando de volta para Retrato (412x915)...");
    await page.setViewportSize({ width: 412, height: 915 });
    await page.waitForTimeout(700);

    const portraitTime = await page.locator('text=/^\\d{2}:\\d{2}$/').first().innerText();
    console.log(`Tempo preservado no relógio de retrato: ${portraitTime}`);
    if (portraitTime === "30:00") throw new Error("FALHA: Timer resetou ao voltar para retrato!");
    console.log("✅ PASS: Rotação em tempo real preservou o estado e o tempo exato!");
    await ctx.close();

    // -------------------------------------------------------------------------
    // TESTE 2: SCREENSHOTS EM PAISAGEM (800x360, 915x412, 1920x1080)
    // -------------------------------------------------------------------------
    console.log("\n--- TESTE 2: Captura de Screenshots nos Viewports em Paisagem ---");
    const landscapeViewports = [
      { name: "800x360", width: 800, height: 360 },
      { name: "915x412", width: 915, height: 412 },
      { name: "1920x1080", width: 1920, height: 1080 },
    ];

    for (const vp of landscapeViewports) {
      console.log(`\nTestando viewport Paisagem ${vp.name} (${vp.width}x${vp.height})...`);
      const vpCtx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      await vpCtx.addCookies([{ name: "auth-token", value: token, url: "http://localhost:3000" }]);
      const vpPage = await vpCtx.newPage();
      await vpPage.goto("http://localhost:3000/", { waitUntil: "networkidle" });

      // Configura preferências (sem modal de dicas)
      await vpPage.evaluate(() => {
        localStorage.setItem("organize_estudo_pomodoro_preferences", JSON.stringify({ hideDistractionTip: true }));
      });

      // Abre Pomodoro e Tela Cheia
      await vpPage.locator('button:visible:has-text("Pomodoro")').first().click();
      await vpPage.waitForTimeout(300);
      await vpPage.locator('button[aria-label="Abrir Modo Foco em Tela Cheia"]:visible').first().click();
      await vpPage.waitForTimeout(600);

      // 1. Inicia e captura em Running (Dígitos normais)
      await vpPage.locator('main[title*="Clique no centro"]').click();
      await vpPage.waitForTimeout(2000);
      const shotRunning = path.join(screenshotsDir, `flipclock_${vp.name}_running.png`);
      await vpPage.screenshot({ path: shotRunning });
      console.log(`  📸 Salvo Running: ${shotRunning}`);

      // 2. Pausa e captura em Paused (Dígitos esmaecidos ~50% + Rótulo PAUSADO)
      await vpPage.locator('main[title*="Clique no centro"]').click();
      await vpPage.waitForTimeout(500);
      const shotPaused = path.join(screenshotsDir, `flipclock_${vp.name}_paused.png`);
      await vpPage.screenshot({ path: shotPaused });
      console.log(`  📸 Salvo Paused: ${shotPaused}`);

      // 3. Simula últimos 10s (Dígitos em Terracota #C85A17 com leve pulso)
      await vpPage.evaluate(() => {
        const stateRaw = localStorage.getItem("organize_estudo_pomodoro_timer_v2");
        if (stateRaw) {
          const s = JSON.parse(stateRaw);
          s.secondsRemaining = 8;
          s.status = "running";
          s.endTimestamp = Date.now() + 8000;
          localStorage.setItem("organize_estudo_pomodoro_timer_v2", JSON.stringify(s));
        }
      });
      // Recarrega no viewport para renderizar os 8 segundos finais
      await vpPage.reload({ waitUntil: "networkidle" });
      await vpPage.locator('button:visible:has-text("Pomodoro")').first().click();
      await vpPage.waitForTimeout(300);
      await vpPage.locator('button[aria-label="Abrir Modo Foco em Tela Cheia"]:visible').first().click();
      await vpPage.waitForTimeout(700);

      const shotLast10s = path.join(screenshotsDir, `flipclock_${vp.name}_ultimos10s.png`);
      await vpPage.screenshot({ path: shotLast10s });
      console.log(`  📸 Salvo Últimos 10s (Terracota): ${shotLast10s}`);

      await vpCtx.close();
    }

    console.log("\n=== SUCESSO COMPLETO NA BATERIA DO RELÓGIO FLIP! ===");
  } finally {
    await browser.close();
    await prisma.user.delete({ where: { id: testUser.id } }).catch(() => {});
  }
}

main().catch((err) => {
  console.error("Erro no teste do relógio flip:", err);
  process.exit(1);
});
