import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';
import { signSessionToken } from '../src/lib/auth';
import { prisma } from '../src/lib/prisma';

const screenshotDir = 'C:\\Users\\david\\.gemini\\antigravity\\brain\\6f635924-a10c-4b1f-b5ca-404a64b55101\\screenshots';

async function run() {
  const user = await prisma.user.findUnique({ where: { email: process.env.TEST_EMAIL ?? 'demo@example.com' } });
  if (!user) throw new Error('David não encontrado');

  const token = await signSessionToken({
    userId: user.id,
    email: user.email,
    displayName: user.displayName || 'David Silva',
    role: user.role,
    tokenVersion: user.tokenVersion || 1,
  });

  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  await context.addCookies([
    { name: 'auth-token', value: token, domain: 'localhost', path: '/' },
  ]);

  const page = await context.newPage();
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  // Clica no botão de Compartilhar no Início
  const shareBtn = page.locator('button:has-text("Compartilhar")').first();
  if (await shareBtn.isVisible()) {
    await shareBtn.click();
  } else {
    // Abre pelo atalho se houver
    await page.evaluate(() => {
      const btn = document.querySelector('button[title*="Compartilhar"]') as HTMLButtonElement;
      if (btn) btn.click();
    });
  }
  await page.waitForTimeout(1000);

  // Captura o modal aberto
  await page.screenshot({
    path: path.join(screenshotDir, 'modal_compartilhar_sem_zeros.png'),
    fullPage: false,
  });

  // Também copia para o diretório raiz de artefatos
  fs.copyFileSync(
    path.join(screenshotDir, 'modal_compartilhar_sem_zeros.png'),
    'C:\\Users\\david\\.gemini\\antigravity\\brain\\6f635924-a10c-4b1f-b5ca-404a64b55101\\modal_compartilhar_sem_zeros.png'
  );

  console.log('Screenshot do modal de compartilhar salvo com sucesso!');
  await browser.close();
}

run().catch(console.error);

