import { chromium } from "playwright";
import { prisma } from "../src/lib/prisma";
import { signSessionToken } from "../src/lib/auth";
import path from "path";
import fs from "fs";
import { spawn, ChildProcess } from "child_process";

const prefix = process.argv[2] || "before"; // "before" or "after"
const artifactsDir = path.resolve("C:/Users/david/.gemini/antigravity/brain/af0714fe-7163-4f88-bea8-9a366236cb07");

const VIEWPORTS = [
  { name: "390x844_mobile", width: 390, height: 844 },
  { name: "768x1024_tablet", width: 768, height: 1024 },
  { name: "1280x800_desktop", width: 1280, height: 800 },
  { name: "1920x1080_full", width: 1920, height: 1080 },
];

async function isPortOpen(port: number): Promise<boolean> {
  try {
    const res = await fetch(`http://localhost:${port}/api/auth/me`);
    return res.status === 200 || res.status === 401;
  } catch {
    return false;
  }
}

async function startServer(): Promise<{ proc?: ChildProcess; port: number }> {
  const port = 3005;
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
    for (const vp of VIEWPORTS) {
      console.log(`\n=== Capturando ${prefix} para ${vp.name} (${vp.width}x${vp.height}) ===`);
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: 2,
      });

      await ctx.addCookies([
        {
          name: "auth-token",
          value: token,
          domain: "localhost",
          path: "/",
          httpOnly: true,
          sameSite: "Lax",
        },
      ]);

      await ctx.addInitScript(() => {
        window.localStorage.setItem('oe_tutorial_seen', 'true');
        window.localStorage.setItem('hasSeenOnboarding', 'true');
        window.localStorage.setItem('organize_onboarding_dismissed', 'true');
      });

      const page = await ctx.newPage();
      await page.goto(`http://localhost:${port}/`, { waitUntil: "networkidle" });
      await page.waitForTimeout(1000);

      // Clicar na aba Cronograma (visível seja no topo desktop ou na barra inferior mobile)
      const cronoBtn = page.locator('button:visible:has-text("Cronograma")').first();
      await cronoBtn.click({ timeout: 10000 });
      await page.waitForTimeout(600);

      // 1. Mês 2 (Parcial / Em andamento - padrão ou clicar)
      const mes2Btn = page.locator('button:has-text("Mês 2")').first();
      if (await mes2Btn.isVisible()) {
        await mes2Btn.click();
        await page.waitForTimeout(500);
      }
      const p2 = path.join(artifactsDir, `cronograma_${prefix}_${vp.name}_mes2_parcial.png`);
      await page.screenshot({ path: p2, fullPage: false });
      console.log(`Salvo: ${p2}`);

      // 2. Mês 1 (100% Concluído)
      const mes1Btn = page.locator('button:has-text("Mês 1")').first();
      if (await mes1Btn.isVisible()) {
        await mes1Btn.click();
        await page.waitForTimeout(500);
        const p1 = path.join(artifactsDir, `cronograma_${prefix}_${vp.name}_mes1_concluido.png`);
        await page.screenshot({ path: p1, fullPage: false });
        console.log(`Salvo: ${p1}`);
      }

      // 3. Mês 6 (Vazio / sugestões)
      const mes6Btn = page.locator('button:has-text("Mês 6")').first();
      if (await mes6Btn.isVisible()) {
        await mes6Btn.click();
        await page.waitForTimeout(500);
        const p6 = path.join(artifactsDir, `cronograma_${prefix}_${vp.name}_mes6_vazio.png`);
        await page.screenshot({ path: p6, fullPage: false });
        console.log(`Salvo: ${p6}`);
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
  console.error("Erro ao capturar screenshots:", err);
  process.exit(1);
});
