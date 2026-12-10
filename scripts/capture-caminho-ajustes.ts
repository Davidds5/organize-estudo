import { chromium } from "playwright";
import { prisma } from "../src/lib/prisma";
import { signSessionToken } from "../src/lib/auth";
import path from "path";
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
  const port = 3007;
  if (await isPortOpen(port)) {
    return { port };
  }

  const proc = spawn("npx", ["next", "start", "-p", String(port)], {
    shell: true,
    stdio: "pipe",
    env: { ...process.env, PORT: String(port) },
  });

  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 500));
    if (await isPortOpen(port)) {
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

    // Clicar no botão do avatar no topo direito
    const avatarBtn = page.locator('header[data-navbar-top="true"] button[aria-label="Abrir menu do usuário"], header[data-navbar-top="true"] button:has(div:has-text("CL")), header[data-navbar-top="true"] button:has(div:has-text("DS"))').first();
    await avatarBtn.click();
    await page.waitForTimeout(400);

    const outPath = path.join(artifactsDir, "caminho_ajustes_celular_390x844.png");
    await page.screenshot({ path: outPath, fullPage: false });
    console.log(`Salvo com sucesso: ${outPath}`);

    await ctx.close();
  } finally {
    await browser.close();
    if (proc) proc.kill();
  }
}

main().catch((err) => {
  console.error("Erro:", err);
  process.exit(1);
});
