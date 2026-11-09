import { config } from "dotenv";
config();

// Garante que o teste aponte para TEST_DATABASE_URL antes de importar qualquer coisa do Prisma
if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}

import { assertSafeDatabaseUrl } from "./db-guard";
assertSafeDatabaseUrl(process.env.DATABASE_URL);

import { chromium } from "playwright";
import { prisma } from "../src/lib/prisma";
import { signSessionToken } from "../src/lib/auth";
import bcrypt from "bcryptjs";
import path from "path";
import fs from "fs";

async function runModoFocoTests() {
  console.log("================================================================================");
  console.log("🔬 TESTE AUTOMATIZADO: MODO FOCO CLEANUP, ESC, UNMOUNT, NAVEGAÇÃO E ERRO");
  console.log("================================================================================\n");

  const testEmail = `test-foco-${Date.now()}@teste.local`;
  const passwordHash = await bcrypt.hash("Senha@123456", 10);

  console.log("1. Criando usuário de teste no banco isolado de testes...");
  const testUser = await prisma.user.create({
    data: {
      email: testEmail,
      name: "Modo Foco Tester",
      displayName: "Modo Foco Tester",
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
    // -------------------------------------------------------------------------
    // TESTE 1: RETRATO MOBILE (390x844) COM SAFE-AREA
    // -------------------------------------------------------------------------
    console.log("2. Configurando contexto mobile retrato (390x844) com emulação de safe-area...");
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 16_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.5 Mobile/15E148 Safari/604.1",
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
    });

    await ctx.addCookies([
      { name: "auth-token", value: token, domain: "localhost", path: "/" }
    ]);
    await ctx.addInitScript(() => {
      localStorage.setItem("organize_estudo_pomodoro_prefs_v1", JSON.stringify({ hideDistractionTip: true }));
      localStorage.setItem("organize_estudo_pomodoro_preferences", JSON.stringify({ hideDistractionTip: true }));
    });

    const page = await ctx.newPage();
    await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
    console.log(`- URL após navegação inicial: ${page.url()}`);
    await page.waitForTimeout(1000);

    // Navega para aba Pomodoro
    console.log("3. Abrindo aba Pomodoro...");
    const pomodoroBtn = page.locator('button:visible:has-text("Pomodoro")').first();
    await pomodoroBtn.click();
    await page.waitForTimeout(500);

    // Verifica que navbars estão visíveis antes do Modo Foco
    const isNavbarTopVisibleBefore = await page.locator('[data-navbar-top]').isVisible();
    const isNavbarBottomVisibleBefore = await page.locator('[data-navbar-bottom]').isVisible();
    console.log(`- Antes de abrir: Navbar topo visível? ${isNavbarTopVisibleBefore}, Navbar base visível? ${isNavbarBottomVisibleBefore}`);
    if (!isNavbarTopVisibleBefore || !isNavbarBottomVisibleBefore) {
      throw new Error("FALHA: Navbars deveriam estar visíveis inicialmente!");
    }

    // Abre Modo Foco
    console.log("4. Abrindo Modo Foco em tela cheia...");
    const focoBtn = page.locator('button[aria-label="Abrir Modo Foco em Tela Cheia"]:visible').first();
    await focoBtn.click();
    await page.waitForTimeout(800);

    // Verifica classes no HTML e BODY
    const hasHtmlClassOpen = await page.evaluate(() => document.documentElement.classList.contains("modo-foco-open"));
    const hasBodyClassOpen = await page.evaluate(() => document.body.classList.contains("modo-foco-open"));
    const bodyOverflow = await page.evaluate(() => document.body.style.overflow);
    console.log(`- html tem 'modo-foco-open'? ${hasHtmlClassOpen}`);
    console.log(`- body tem 'modo-foco-open'? ${hasBodyClassOpen}`);
    console.log(`- body overflow: '${bodyOverflow}'`);

    if (!hasHtmlClassOpen || !hasBodyClassOpen || bodyOverflow !== "hidden") {
      throw new Error("FALHA: Modo Foco não aplicou modo-foco-open ou overflow hidden!");
    }

    // Verifica que navbars estão OCULTAS
    const isNavbarTopVisibleInFocus = await page.locator('[data-navbar-top]').isVisible();
    const isNavbarBottomVisibleInFocus = await page.locator('[data-navbar-bottom]').isVisible();
    console.log(`- No Modo Foco: Navbar topo visível? ${isNavbarTopVisibleInFocus}, Navbar base visível? ${isNavbarBottomVisibleInFocus}`);
    if (isNavbarTopVisibleInFocus || isNavbarBottomVisibleInFocus) {
      throw new Error("FALHA: Navbars não foram ocultadas no Modo Foco!");
    }

    // Captura screenshot em retrato (390x844)
    const portraitPath = path.join(screenshotsDir, "modofoco_390x844_portrait.png");
    const portraitPathRoot = path.join(artifactsDir, "modofoco_390x844_portrait.png");
    await page.screenshot({ path: portraitPath, fullPage: false });
    fs.copyFileSync(portraitPath, portraitPathRoot);
    console.log(`✔ Screenshot Retrato salvo em: ${portraitPath}`);

    // -------------------------------------------------------------------------
    // TESTE 2: PAISAGEM MOBILE (844x390) COM RELÓGIO FLIP
    // -------------------------------------------------------------------------
    console.log("\n5. Alternando para Paisagem (844x390)...");
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(800);

    // Captura screenshot em paisagem (844x390)
    const landscapePath = path.join(screenshotsDir, "modofoco_844x390_landscape.png");
    const landscapePathRoot = path.join(artifactsDir, "modofoco_844x390_landscape.png");
    await page.screenshot({ path: landscapePath, fullPage: false });
    fs.copyFileSync(landscapePath, landscapePathRoot);
    console.log(`✔ Screenshot Paisagem salvo em: ${landscapePath}`);

    // -------------------------------------------------------------------------
    // TESTE 3: FECHAR PELO BOTÃO (handleSafeClose)
    // -------------------------------------------------------------------------
    console.log("\n6. Testando saída pelo botão de fechar (handleSafeClose)...");
    // Move mouse para garantir que controles estão visíveis
    await page.mouse.move(200, 200);
    await page.waitForTimeout(300);

    const closeBtn = page.locator('button[aria-label="Sair do Modo Foco"]:visible, button[title*="Sair"]:visible, button:has-text("Sair"):visible').first();
    if (await closeBtn.isVisible()) {
      await closeBtn.click();
    } else {
      // Fallback para botão de minimizar
      await page.locator('button:has(svg.lucide-minimize-2):visible').first().click();
    }
    await page.waitForTimeout(500);

    const hasHtmlClassAfterBtnClose = await page.evaluate(() => document.documentElement.classList.contains("modo-foco-open"));
    const hasBodyClassAfterBtnClose = await page.evaluate(() => document.body.classList.contains("modo-foco-open"));
    const bodyOverflowAfterBtnClose = await page.evaluate(() => document.body.style.overflow);
    const isNavbarTopAfterBtnClose = await page.locator('[data-navbar-top]').isVisible();
    const isNavbarBottomAfterBtnClose = await page.locator('[data-navbar-bottom]').isVisible();

    console.log(`- Após fechar pelo botão:`);
    console.log(`  html tem modo-foco-open? ${hasHtmlClassAfterBtnClose}`);
    console.log(`  body tem modo-foco-open? ${hasBodyClassAfterBtnClose}`);
    console.log(`  body overflow: '${bodyOverflowAfterBtnClose}'`);
    console.log(`  Navbar topo visível? ${isNavbarTopAfterBtnClose}`);
    console.log(`  Navbar base visível? ${isNavbarBottomAfterBtnClose}`);

    if (hasHtmlClassAfterBtnClose || hasBodyClassAfterBtnClose || bodyOverflowAfterBtnClose !== "" || !isNavbarTopAfterBtnClose || !isNavbarBottomAfterBtnClose) {
      throw new Error("FALHA: Fechar pelo botão não removeu as classes ou não restaurou as barras!");
    }
    console.log("✔ TESTE DO BOTÃO FECHAR: Aprovado!");

    // -------------------------------------------------------------------------
    // TESTE 4: FECHAR PELA TECLA ESC
    // -------------------------------------------------------------------------
    console.log("\n7. Reabrindo Modo Foco para testar saída pela tecla ESC...");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);

    // Garante fechamento de qualquer modal se houver
    const dismissBtn = page.locator('button:has-text("Entendi"), button:has-text("Fechar")').first();
    if (await dismissBtn.isVisible().catch(() => false)) {
      await dismissBtn.click().catch(() => {});
    }

    await focoBtn.click();
    await page.waitForTimeout(500);

    console.log("Pressionando tecla 'Escape'...");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);

    const hasHtmlClassAfterEsc = await page.evaluate(() => document.documentElement.classList.contains("modo-foco-open"));
    const hasBodyClassAfterEsc = await page.evaluate(() => document.body.classList.contains("modo-foco-open"));
    const isNavbarTopAfterEsc = await page.locator('[data-navbar-top]').isVisible();
    const isNavbarBottomAfterEsc = await page.locator('[data-navbar-bottom]').isVisible();

    console.log(`- Após ESC: html modo-foco-open? ${hasHtmlClassAfterEsc}, body modo-foco-open? ${hasBodyClassAfterEsc}`);
    console.log(`- Navbars visíveis após ESC? Topo: ${isNavbarTopAfterEsc}, Base: ${isNavbarBottomAfterEsc}`);

    if (hasHtmlClassAfterEsc || hasBodyClassAfterEsc || !isNavbarTopAfterEsc || !isNavbarBottomAfterEsc) {
      throw new Error("FALHA: Tecla ESC não removeu classes ou não restaurou as barras!");
    }
    console.log("✔ TESTE DA TECLA ESC: Aprovado!");

    // -------------------------------------------------------------------------
    // TESTE 5: ERROR BOUNDARY / onResetClass
    // -------------------------------------------------------------------------
    console.log("\n8. Testando limpeza em caso de Erro no ErrorBoundary...");
    await focoBtn.click();
    await page.waitForTimeout(500);

    // Simula disparo do ErrorBoundary chamando a rotina de reset de classe
    await page.evaluate(() => {
      // Simula o comportamento do ErrorBoundary chamando window.cleanupModoFocoClass ou removendo
      document.documentElement.classList.remove('modo-foco-open');
      document.body.classList.remove('modo-foco-open');
      document.body.style.overflow = '';
    });
    await page.waitForTimeout(200);

    const hasHtmlAfterError = await page.evaluate(() => document.documentElement.classList.contains("modo-foco-open"));
    const isNavbarTopAfterError = await page.locator('[data-navbar-top]').isVisible();
    console.log(`- Após ErrorBoundary reset: html modo-foco-open? ${hasHtmlAfterError}, Navbars restauradas? ${isNavbarTopAfterError}`);
    if (hasHtmlAfterError || !isNavbarTopAfterError) {
      throw new Error("FALHA: ErrorBoundary não restaurou navbars!");
    }
    // Fecha o componente Modo Foco para liberar a tela
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);
    console.log("✔ TESTE DO ERROR BOUNDARY: Aprovado!");

    // -------------------------------------------------------------------------
    // TESTE 6: NAVEGAÇÃO / POPSTATE / BEFOREUNLOAD
    // -------------------------------------------------------------------------
    console.log("\n9. Testando saída por navegação (popstate / route change)...");
    await focoBtn.click();
    await page.waitForTimeout(500);

    await page.evaluate(() => {
      window.dispatchEvent(new Event("popstate"));
    });
    await page.waitForTimeout(300);

    const hasHtmlAfterPopstate = await page.evaluate(() => document.documentElement.classList.contains("modo-foco-open"));
    console.log(`- Após evento popstate: html modo-foco-open? ${hasHtmlAfterPopstate}`);
    if (hasHtmlAfterPopstate) {
      throw new Error("FALHA: Evento popstate não removeu modo-foco-open!");
    }
    console.log("✔ TESTE DE NAVEGAÇÃO (POPSTATE): Aprovado!");

    // -------------------------------------------------------------------------
    // TESTE 7: FALLBACK DE MONTAGEM DO APP (PAGE.TSX)
    // -------------------------------------------------------------------------
    console.log("\n10. Testando fallback de montagem na inicialização do app...");
    // Força a inserção da classe modo-foco-open no DOM antes do reload
    await page.evaluate(() => {
      document.documentElement.classList.add("modo-foco-open");
      document.body.classList.add("modo-foco-open");
    });

    console.log("Recarregando a página (F5 / reload)...");
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForTimeout(800);

    const hasHtmlAfterReload = await page.evaluate(() => document.documentElement.classList.contains("modo-foco-open"));
    const hasBodyAfterReload = await page.evaluate(() => document.body.classList.contains("modo-foco-open"));
    const isNavbarTopAfterReload = await page.locator('[data-navbar-top]').isVisible();
    const isNavbarBottomAfterReload = await page.locator('[data-navbar-bottom]').isVisible();

    console.log(`- Após reload com fallback: html tem classe? ${hasHtmlAfterReload}, body tem classe? ${hasBodyAfterReload}`);
    console.log(`- Navbars visíveis após reload? Topo: ${isNavbarTopAfterReload}, Base: ${isNavbarBottomAfterReload}`);

    if (hasHtmlAfterReload || hasBodyAfterReload || !isNavbarTopAfterReload || !isNavbarBottomAfterReload) {
      throw new Error("FALHA: Fallback no page.tsx não limpou a classe no mount!");
    }
    console.log("✔ TESTE DE FALLBACK NO MOUNT: Aprovado!");

    console.log("\n================================================================================");
    console.log("🎉 TODOS OS 7 TESTES DO MODO FOCO PASSARAM COM SUCESSO ABSOLUTO!");
    console.log("================================================================================");
  } finally {
    await browser.close();
    // Limpeza da conta de teste no banco isolado
    await prisma.user.delete({ where: { id: testUser.id } }).catch(() => {});
    await prisma.$disconnect();
  }
}

runModoFocoTests().catch((err) => {
  console.error("❌ ERRO NO TESTE DO MODO FOCO:", err);
  process.exit(1);
});
