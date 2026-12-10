import { chromium } from "playwright";
import { prisma } from "../src/lib/prisma";
import { signSessionToken } from "../src/lib/auth";
import path from "path";
import fs from "fs";
import { spawn, ChildProcess } from "child_process";

const artifactsDir = path.resolve("C:/Users/david/.gemini/antigravity/brain/af0714fe-7163-4f88-bea8-9a366236cb07");

async function isPortOpen(port: number): Promise<boolean> {
  try {
    const res = await fetch(`http://localhost:${port}/api/auth/me`);
    return res.status === 200 || res.status === 401;
  } catch {
    return false;
  }
}

async function startServer(): Promise<{ proc?: ChildProcess; port: number }> {
  const port = 3006;
  if (await isPortOpen(port)) {
    console.log(`Port ${port} already open, reusing server`);
    return { port };
  }

  console.log(`Starting next start on port ${port}...`);
  const proc = spawn("npx", ["next", "start", "-p", String(port)], {
    shell: true,
    stdio: "pipe",
    env: { ...process.env, PORT: String(port) },
  });

  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 500));
    if (await isPortOpen(port)) {
      console.log(`Server ready on port ${port}`);
      return { proc, port };
    }
  }

  throw new Error("Server failed to start in 20 seconds");
}

async function main() {
  const user = await prisma.user.findUnique({
    where: { email: process.env.TEST_EMAIL ?? 'demo@example.com' },
  });

  if (!user) throw new Error("Usuário não encontrado");

  const token = await signSessionToken({
    userId: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    tokenVersion: user.tokenVersion ?? 1,
  });

  const { proc, port } = await startServer();

  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  try {
    // -------------------------------------------------------------
    // 1. MOBILE 390x844 (Retrato)
    // -------------------------------------------------------------
    console.log("\n=== 1. Testando Mobile 390x844 ===");
    {
      const ctx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
      });
      await ctx.addCookies([{
        name: "auth-token",
        value: token,
        domain: "localhost",
        path: "/",
        httpOnly: true,
        sameSite: "Lax",
      }]);
      await ctx.addInitScript(() => {
        window.localStorage.setItem('oe_tutorial_seen', 'true');
        window.localStorage.setItem('hasSeenOnboarding', 'true');
      });

      const page = await ctx.newPage();
      await page.goto(`http://localhost:${port}/`, { waitUntil: "networkidle" });
      await page.waitForTimeout(800);

      // Checa bottom navbar e top header
      const bottomNav = page.locator('[data-navbar-bottom="true"]');
      const topNav = page.locator('[data-navbar-top="true"]');
      const sideNav = page.locator('[data-navbar-side="true"]');

      console.log("Mobile bottomNav visível:", await bottomNav.isVisible());
      console.log("Mobile topNav visível:", await topNav.isVisible());
      console.log("Mobile sideNav visível:", await sideNav.isVisible()); // deve ser false

      const pMobileInicio = path.join(artifactsDir, "nav_mobile_390x844_inicio.png");
      await page.screenshot({ path: pMobileInicio, fullPage: false });
      console.log(`Salvo: ${pMobileInicio}`);

      // Navegar para Cronograma via bottom nav
      const cronoBtn = bottomNav.locator('button:has-text("Cronograma")').first();
      await cronoBtn.click();
      await page.waitForTimeout(500);

      const pMobileCrono = path.join(artifactsDir, "nav_mobile_390x844_cronograma.png");
      await page.screenshot({ path: pMobileCrono, fullPage: false });
      console.log(`Salvo: ${pMobileCrono}`);

      // Navegar para Agenda via bottom nav
      const agendaBtn = bottomNav.locator('button:has-text("Agenda")').first();
      await agendaBtn.click();
      await page.waitForTimeout(500);

      const pMobileAgenda = path.join(artifactsDir, "nav_mobile_390x844_agenda.png");
      await page.screenshot({ path: pMobileAgenda, fullPage: false });
      console.log(`Salvo: ${pMobileAgenda}`);

      await ctx.close();
    }

    // -------------------------------------------------------------
    // 2. MOBILE 844x390 (Paisagem / Landscape)
    // -------------------------------------------------------------
    console.log("\n=== 2. Testando Mobile 844x390 (Landscape) ===");
    {
      const ctx = await browser.newContext({
        viewport: { width: 844, height: 390 },
        deviceScaleFactor: 2,
      });
      await ctx.addCookies([{
        name: "auth-token",
        value: token,
        domain: "localhost",
        path: "/",
        httpOnly: true,
        sameSite: "Lax",
      }]);
      await ctx.addInitScript(() => {
        window.localStorage.setItem('oe_tutorial_seen', 'true');
        window.localStorage.setItem('hasSeenOnboarding', 'true');
      });

      const page = await ctx.newPage();
      await page.goto(`http://localhost:${port}/`, { waitUntil: "networkidle" });
      await page.waitForTimeout(800);

      const pLandscape = path.join(artifactsDir, "nav_mobile_landscape_844x390.png");
      await page.screenshot({ path: pLandscape, fullPage: false });
      console.log(`Salvo: ${pLandscape}`);

      await ctx.close();
    }

    // -------------------------------------------------------------
    // 3. TABLET 768x1024
    // -------------------------------------------------------------
    console.log("\n=== 3. Testando Tablet 768x1024 ===");
    {
      const ctx = await browser.newContext({
        viewport: { width: 768, height: 1024 },
        deviceScaleFactor: 2,
      });
      await ctx.addCookies([{
        name: "auth-token",
        value: token,
        domain: "localhost",
        path: "/",
        httpOnly: true,
        sameSite: "Lax",
      }]);
      await ctx.addInitScript(() => {
        window.localStorage.setItem('oe_tutorial_seen', 'true');
        window.localStorage.setItem('hasSeenOnboarding', 'true');
      });

      const page = await ctx.newPage();
      await page.goto(`http://localhost:${port}/`, { waitUntil: "networkidle" });
      await page.waitForTimeout(800);

      const pTablet = path.join(artifactsDir, "nav_tablet_768x1024_inicio.png");
      await page.screenshot({ path: pTablet, fullPage: false });
      console.log(`Salvo: ${pTablet}`);

      await ctx.close();
    }

    // -------------------------------------------------------------
    // 4. DESKTOP 1280x800 (Expandida & Colapsada)
    // -------------------------------------------------------------
    console.log("\n=== 4. Testando Desktop 1280x800 ===");
    {
      const ctx = await browser.newContext({
        viewport: { width: 1280, height: 800 },
        deviceScaleFactor: 2,
      });
      await ctx.addCookies([{
        name: "auth-token",
        value: token,
        domain: "localhost",
        path: "/",
        httpOnly: true,
        sameSite: "Lax",
      }]);
      await ctx.addInitScript(() => {
        window.localStorage.setItem('oe_tutorial_seen', 'true');
        window.localStorage.setItem('hasSeenOnboarding', 'true');
        window.localStorage.setItem('sidebar_collapsed', 'false');
      });

      const page = await ctx.newPage();
      await page.goto(`http://localhost:${port}/`, { waitUntil: "networkidle" });
      await page.waitForTimeout(800);

      const sideNav = page.locator('[data-navbar-side="true"]');
      console.log("Desktop sideNav visível:", await sideNav.isVisible());

      // 4.1 Expandida
      const p1280Exp = path.join(artifactsDir, "nav_desktop_1280x800_expanded.png");
      await page.screenshot({ path: p1280Exp, fullPage: false });
      console.log(`Salvo: ${p1280Exp}`);

      // 4.2 Colapsar
      const collapseBtn = sideNav.locator('button[aria-label="Recolher barra lateral"], button[title="Recolher barra lateral"]').first();
      if (await collapseBtn.isVisible()) {
        await collapseBtn.click();
        await page.waitForTimeout(400);
      }

      const p1280Col = path.join(artifactsDir, "nav_desktop_1280x800_collapsed.png");
      await page.screenshot({ path: p1280Col, fullPage: false });
      console.log(`Salvo: ${p1280Col}`);

      // Navegar para Cronograma com lateral colapsada
      const cronoItem = sideNav.locator('button[title="Cronograma"]').first();
      if (await cronoItem.isVisible()) {
        await cronoItem.click();
        await page.waitForTimeout(500);
      }

      const p1280CronoCol = path.join(artifactsDir, "nav_desktop_1280x800_crono_collapsed.png");
      await page.screenshot({ path: p1280CronoCol, fullPage: false });
      console.log(`Salvo: ${p1280CronoCol}`);

      await ctx.close();
    }

    // -------------------------------------------------------------
    // 5. FULL DESKTOP 1920x1080 (Expandida & Colapsada)
    // -------------------------------------------------------------
    console.log("\n=== 5. Testando Full Desktop 1920x1080 ===");
    {
      const ctx = await browser.newContext({
        viewport: { width: 1920, height: 1080 },
        deviceScaleFactor: 2,
      });
      await ctx.addCookies([{
        name: "auth-token",
        value: token,
        domain: "localhost",
        path: "/",
        httpOnly: true,
        sameSite: "Lax",
      }]);
      await ctx.addInitScript(() => {
        window.localStorage.setItem('oe_tutorial_seen', 'true');
        window.localStorage.setItem('hasSeenOnboarding', 'true');
        window.localStorage.setItem('sidebar_collapsed', 'false');
      });

      const page = await ctx.newPage();
      await page.goto(`http://localhost:${port}/`, { waitUntil: "networkidle" });
      await page.waitForTimeout(800);

      const sideNav = page.locator('[data-navbar-side="true"]');

      // 5.1 Expandida
      const p1920Exp = path.join(artifactsDir, "nav_desktop_1920x1080_expanded.png");
      await page.screenshot({ path: p1920Exp, fullPage: false });
      console.log(`Salvo: ${p1920Exp}`);

      // 5.2 Colapsar
      const collapseBtn = sideNav.locator('button[aria-label="Recolher barra lateral"], button[title="Recolher barra lateral"]').first();
      if (await collapseBtn.isVisible()) {
        await collapseBtn.click();
        await page.waitForTimeout(400);
      }

      const p1920Col = path.join(artifactsDir, "nav_desktop_1920x1080_collapsed.png");
      await page.screenshot({ path: p1920Col, fullPage: false });
      console.log(`Salvo: ${p1920Col}`);

      await ctx.close();
    }

    // -------------------------------------------------------------
    // 6. TESTE DO MODO FOCO (OCULTAÇÃO TOTAL E RETORNO)
    // -------------------------------------------------------------
    console.log("\n=== 6. Testando Modo Foco ===");
    {
      const ctx = await browser.newContext({
        viewport: { width: 1280, height: 800 },
        deviceScaleFactor: 2,
      });
      await ctx.addCookies([{
        name: "auth-token",
        value: token,
        domain: "localhost",
        path: "/",
        httpOnly: true,
        sameSite: "Lax",
      }]);
      await ctx.addInitScript(() => {
        window.localStorage.setItem('oe_tutorial_seen', 'true');
        window.localStorage.setItem('hasSeenOnboarding', 'true');
      });

      const page = await ctx.newPage();
      await page.goto(`http://localhost:${port}/`, { waitUntil: "networkidle" });
      await page.waitForTimeout(800);

      // Ir para Pomodoro
      const sideNav = page.locator('[data-navbar-side="true"]');
      const pomodoroBtn = sideNav.locator('button:has-text("Pomodoro")').first();
      await pomodoroBtn.click();
      await page.waitForTimeout(600);

      // Clicar no botão Modo Foco / Tela Cheia
      const focoBtn = page.locator('button:has-text("Modo Foco"), button:has-text("Foco Imersivo"), button[title*="Foco"]').first();
      if (await focoBtn.isVisible()) {
        console.log("Ativando Modo Foco...");
        await focoBtn.click();
        await page.waitForTimeout(800);

        // Verificar se html ou body tem classe modo-foco-open
        const hasClass = await page.evaluate(() => document.documentElement.classList.contains('modo-foco-open') || document.body.classList.contains('modo-foco-open'));
        console.log("HTML/Body possui classe .modo-foco-open:", hasClass);

        // Verificar visibilidade das barras
        const topNavVis = await page.locator('[data-navbar-top="true"]').isVisible();
        const sideNavVis = await page.locator('[data-navbar-side="true"]').isVisible();
        const bottomNavVis = await page.locator('[data-navbar-bottom="true"]').isVisible();
        console.log(`No Modo Foco: topNavVis=${topNavVis}, sideNavVis=${sideNavVis}, bottomNavVis=${bottomNavVis}`);

        const pFocoActive = path.join(artifactsDir, "nav_modo_foco_active.png");
        await page.screenshot({ path: pFocoActive, fullPage: false });
        console.log(`Salvo: ${pFocoActive}`);

        // Sair do Modo Foco via tecla Escape
        console.log("Pressionando Escape para sair do Modo Foco...");
        await page.keyboard.press("Escape");
        await page.waitForTimeout(800);

        const hasClassAfter = await page.evaluate(() => document.documentElement.classList.contains('modo-foco-open') || document.body.classList.contains('modo-foco-open'));
        console.log("Após Escape, classe .modo-foco-open removida:", !hasClassAfter);

        const sideNavVisAfter = await page.locator('[data-navbar-side="true"]').isVisible();
        console.log(`Após Escape: sideNavVis=${sideNavVisAfter}`);

        const pFocoExited = path.join(artifactsDir, "nav_modo_foco_exited.png");
        await page.screenshot({ path: pFocoExited, fullPage: false });
        console.log(`Salvo: ${pFocoExited}`);
      } else {
        console.log("Botão de Modo Foco não localizado diretamente, testando classe CSS no documento...");
        await page.evaluate(() => document.documentElement.classList.add('modo-foco-open'));
        await page.waitForTimeout(300);

        const topNavVis = await page.locator('[data-navbar-top="true"]').isVisible();
        const sideNavVis = await page.locator('[data-navbar-side="true"]').isVisible();
        console.log(`Com .modo-foco-open: topNavVis=${topNavVis}, sideNavVis=${sideNavVis}`);

        const pFocoActive = path.join(artifactsDir, "nav_modo_foco_active.png");
        await page.screenshot({ path: pFocoActive, fullPage: false });
        console.log(`Salvo: ${pFocoActive}`);

        await page.evaluate(() => document.documentElement.classList.remove('modo-foco-open'));
        await page.waitForTimeout(300);

        const pFocoExited = path.join(artifactsDir, "nav_modo_foco_exited.png");
        await page.screenshot({ path: pFocoExited, fullPage: false });
        console.log(`Salvo: ${pFocoExited}`);
      }

      await ctx.close();
    }

  } finally {
    await browser.close();
    if (proc) {
      console.log("Encerrando servidor local...");
      proc.kill();
    }
  }
}

main().catch((err) => {
  console.error("Erro na bateria de testes:", err);
  process.exit(1);
});
