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
    // 1. DESKTOP (1440x900)
    console.log("Capturando Desktop (1440x900)...");
    const deskCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
    });
    await deskCtx.addCookies([
      { name: "auth-token", value: token, domain: "localhost", path: "/" },
    ]);
    const deskPage = await deskCtx.newPage();
    await deskPage.goto("http://localhost:3000/", { waitUntil: "networkidle" });
    await deskPage.waitForTimeout(1000);

    const deskPath = path.join(screenshotsDir, "inicio_detalhes_desktop.png");
    const deskPathRoot = path.join(artifactsDir, "inicio_detalhes_desktop.png");
    await deskPage.screenshot({ path: deskPath, fullPage: false });
    fs.copyFileSync(deskPath, deskPathRoot);
    console.log(`✔ Desktop screenshot salvo: ${deskPath}`);

    // 2. MOBILE (390x844)
    console.log("Capturando Mobile (390x844)...");
    const mobCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 16_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.5 Mobile/15E148 Safari/604.1",
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
    });
    await mobCtx.addCookies([
      { name: "auth-token", value: token, domain: "localhost", path: "/" },
    ]);
    const mobPage = await mobCtx.newPage();
    await mobPage.goto("http://localhost:3000/", { waitUntil: "networkidle" });
    await mobPage.waitForTimeout(1000);

    const mobPath = path.join(screenshotsDir, "inicio_detalhes_mobile.png");
    const mobPathRoot = path.join(artifactsDir, "inicio_detalhes_mobile.png");
    await mobPage.screenshot({ path: mobPath, fullPage: false });
    fs.copyFileSync(mobPath, mobPathRoot);
    console.log(`✔ Mobile screenshot salvo: ${mobPath}`);

    console.log("Concluído!");
  } finally {
    await browser.close();
    await prisma.$disconnect();
  }
}

main().catch(console.error);
