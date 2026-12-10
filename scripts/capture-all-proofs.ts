import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';
import { signSessionToken } from '../src/lib/auth';
import { PrismaClient } from '@prisma/client';

const screenshotDir = 'C:\\Users\\david\\.gemini\\antigravity\\brain\\6f635924-a10c-4b1f-b5ca-404a64b55101\\screenshots';
if (!fs.existsSync(screenshotDir)) {
  fs.mkdirSync(screenshotDir, { recursive: true });
}

const prisma = new PrismaClient();

async function getAuthCookie(email = process.env.TEST_EMAIL ?? 'demo@example.com') {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error('Usuário não encontrado: ' + email);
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

  console.log('1. Capturando Início Desktop (1440x900) com dados...');
  const deskContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  await deskContext.addCookies([
    { name: 'auth-token', value: token, domain: 'localhost', path: '/' },
  ]);
  const deskPage = await deskContext.newPage();
  await deskPage.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
  await deskPage.waitForTimeout(1200);

  await deskPage.screenshot({
    path: path.join(screenshotDir, 'inicio_1440x900_com_dados.png'),
    fullPage: false,
  });

  console.log('2. Capturando Início Mobile (390x844) com dados...');
  const mobContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1',
  });
  await mobContext.addCookies([
    { name: 'auth-token', value: token, domain: 'localhost', path: '/' },
  ]);
  const mobPage = await mobContext.newPage();
  await mobPage.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
  await mobPage.waitForTimeout(1200);

  await mobPage.screenshot({
    path: path.join(screenshotDir, 'inicio_390x844_com_dados.png'),
    fullPage: false,
  });

  console.log('3. Testando Modo Foco Retrato Mobile (390x844) sem vazamento...');
  // Clica no Pomodoro da barra inferior mobile
  await mobPage.click('nav[data-navbar-bottom] button:has-text("Pomodoro")');
  await mobPage.waitForTimeout(800);

  // Abre o Modo Foco
  await mobPage.click('button[aria-label="Abrir Modo Foco em Tela Cheia"]');
  await mobPage.waitForTimeout(1000);

  await mobPage.screenshot({
    path: path.join(screenshotDir, 'modofoco_390x844_portrait_fixed.png'),
    fullPage: false,
  });

  console.log('4. Testando Modo Foco Paisagem Mobile (844x390)...');
  const landscapeContext = await browser.newContext({
    viewport: { width: 844, height: 390 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1',
  });
  await landscapeContext.addCookies([
    { name: 'auth-token', value: token, domain: 'localhost', path: '/' },
  ]);
  const landscapePage = await landscapeContext.newPage();
  await landscapePage.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
  await landscapePage.waitForTimeout(1000);

  // Navega para Pomodoro via navbar mobile
  await landscapePage.click('nav[data-navbar-bottom] button:has-text("Pomodoro")');
  await landscapePage.waitForTimeout(800);

  await landscapePage.click('button[aria-label="Abrir Modo Foco em Tela Cheia"]');
  await landscapePage.waitForTimeout(1000);

  await landscapePage.screenshot({
    path: path.join(screenshotDir, 'modofoco_844x390_landscape_fixed.png'),
    fullPage: false,
  });

  // 5. Estado Vazio (Criando conta temporária vazia)
  console.log('5. Capturando estados vazios com conta descartável...');
  const emptyEmail = `empty_${Date.now()}@exemplo.com`;
  const emptyUser = await prisma.user.create({
    data: {
      name: 'Aluno Novo',
      displayName: 'Novo',
      email: emptyEmail,
      passwordHash: 'dummy',
      baseDays: 0,
      targetDays: 180,
    },
  });

  const emptyToken = await signSessionToken({
    userId: emptyUser.id,
    email: emptyUser.email,
    displayName: emptyUser.displayName,
    role: emptyUser.role,
    tokenVersion: 0,
  });

  // Desktop Vazio
  const emptyDeskContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  await emptyDeskContext.addCookies([
    { name: 'auth-token', value: emptyToken, domain: 'localhost', path: '/' },
  ]);
  const emptyDeskPage = await emptyDeskContext.newPage();
  await emptyDeskPage.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
  await emptyDeskPage.waitForTimeout(1200);

  await emptyDeskPage.screenshot({
    path: path.join(screenshotDir, 'inicio_1440x900_vazio.png'),
    fullPage: false,
  });

  // Mobile Vazio
  const emptyMobContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  await emptyMobContext.addCookies([
    { name: 'auth-token', value: emptyToken, domain: 'localhost', path: '/' },
  ]);
  const emptyMobPage = await emptyMobContext.newPage();
  await emptyMobPage.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
  await emptyMobPage.waitForTimeout(1200);

  await emptyMobPage.screenshot({
    path: path.join(screenshotDir, 'inicio_390x844_vazio.png'),
    fullPage: false,
  });

  // Limpeza estrita da conta vazia descartável
  await prisma.user.delete({ where: { id: emptyUser.id } });
  console.log('Conta vazia temporária removida com segurança.');

  await browser.close();
  console.log('Todos os screenshots capturados com sucesso!');
}

run().catch((e) => {
  console.error('Erro ao capturar screenshots:', e);
  process.exit(1);
});
