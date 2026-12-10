import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';

const screenshotDir = 'C:\\Users\\david\\.gemini\\antigravity\\brain\\6f635924-a10c-4b1f-b5ca-404a64b55101\\screenshots';
if (!fs.existsSync(screenshotDir)) {
  fs.mkdirSync(screenshotDir, { recursive: true });
}

import { signSessionToken } from '../src/lib/auth';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function getAuthCookie() {
  const user = await prisma.user.findUnique({ where: { email: process.env.TEST_EMAIL ?? 'demo@example.com' } });
  if (!user) throw new Error('Usuário não encontrado');
  return await signSessionToken({
    userId: user.id,
    email: user.email,
    displayName: user.displayName || 'David Silva',
    role: user.role,
    tokenVersion: user.tokenVersion || 0,
  });
}

async function run() {
  const token = await getAuthCookie();

  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  // 1. Desktop 1440x900
  const deskContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  await deskContext.addCookies([
    {
      name: 'auth-token',
      value: token,
      domain: 'localhost',
      path: '/',
    },
  ]);
  const deskPage = await deskContext.newPage();
  await deskPage.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
  await deskPage.waitForTimeout(1000);

  // Aba Cronograma
  await deskPage.click('button:has-text("Cronograma")');
  await deskPage.waitForTimeout(1000);
  await deskPage.screenshot({
    path: path.join(screenshotDir, 'cronograma_1440x900.png'),
    fullPage: false,
  });

  // Aba Progresso
  await deskPage.click('button:has-text("Progresso")');
  await deskPage.waitForTimeout(1000);
  await deskPage.screenshot({
    path: path.join(screenshotDir, 'progresso_1440x900.png'),
    fullPage: false,
  });

  // Aba Diário
  await deskPage.click('button:has-text("Diário")');
  await deskPage.waitForTimeout(1000);
  await deskPage.screenshot({
    path: path.join(screenshotDir, 'diario_1440x900.png'),
    fullPage: false,
  });

  // Aba Ajustes
  await deskPage.click('button:has-text("Ajustes")');
  await deskPage.waitForTimeout(1000);
  await deskPage.screenshot({
    path: path.join(screenshotDir, 'ajustes_1440x900.png'),
    fullPage: false,
  });

  await deskContext.close();

  // 2. Mobile 390x844
  const mobContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
  });
  await mobContext.addCookies([
    {
      name: 'auth-token',
      value: token,
      domain: 'localhost',
      path: '/',
    },
  ]);
  const mobPage = await mobContext.newPage();
  await mobPage.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
  await mobPage.waitForTimeout(1000);

  // Mobile Cronograma
  await mobPage.locator('button:visible:has-text("Cronograma")').first().click();
  await mobPage.waitForTimeout(1000);
  await mobPage.screenshot({
    path: path.join(screenshotDir, 'cronograma_390x844.png'),
    fullPage: false,
  });

  // Mobile Progresso
  await mobPage.locator('button:visible:has-text("Progresso")').first().click();
  await mobPage.waitForTimeout(1000);
  await mobPage.screenshot({
    path: path.join(screenshotDir, 'progresso_390x844.png'),
    fullPage: false,
  });

  // Mobile Diário
  await mobPage.locator('button:visible:has-text("Diário")').first().click();
  await mobPage.waitForTimeout(1000);
  await mobPage.screenshot({
    path: path.join(screenshotDir, 'diario_390x844.png'),
    fullPage: false,
  });

  // Mobile Ajustes: abre o menu do usuário e clica em Configurações
  await mobPage.locator('button[title*="David"], button[title*="Minha Conta"]').first().click();
  await mobPage.waitForTimeout(500);
  await mobPage.locator('button:has-text("Configurações")').first().click();
  await mobPage.waitForTimeout(1000);
  await mobPage.screenshot({
    path: path.join(screenshotDir, 'ajustes_390x844.png'),
    fullPage: false,
  });

  await mobContext.close();
  await prisma.$disconnect();
  await browser.close();

  console.log('Screenshots capturados com sucesso!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
