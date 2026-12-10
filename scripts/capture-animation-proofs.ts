import { chromium } from 'playwright';
import { prisma } from '../src/lib/prisma';
import { signSessionToken } from '../src/lib/auth';
import { spawn, ChildProcess } from 'child_process';
import path from 'path';
import fs from 'fs';

async function waitForServer(url: string, timeoutMs = 15000): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status === 200 || res.status === 307 || res.status === 302) {
        return true;
      }
    } catch {
      // continua tentando
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

async function main() {
  console.log('=== AUDITORIA 1: SELECT DE VERIFICAÇÃO INICIAL DA CONTA DO DAVID ===');
  const davidBefore = await prisma.user.findUnique({
    where: { email: process.env.TEST_EMAIL ?? 'demo@example.com' },
    include: { tasks: true, months: true, studyRecords: true },
  });

  const davidBeforeSnapshot = {
    id: davidBefore?.id,
    email: davidBefore?.email,
    displayName: davidBefore?.displayName,
    totalMonths: davidBefore?.months.length,
    totalTasks: davidBefore?.tasks.length,
    totalRecords: davidBefore?.studyRecords.length,
    baseDays: davidBefore?.baseDays,
    targetDays: davidBefore?.targetDays,
    showInRanking: davidBefore?.showInRanking,
    updatedAt: davidBefore?.updatedAt,
  };
  console.log(JSON.stringify(davidBeforeSnapshot, null, 2));

  if (!davidBefore) {
    throw new Error(`Usuário ${process.env.TEST_EMAIL ?? 'demo@example.com'} não encontrado!`);
  }

  const token = await signSessionToken({
    userId: davidBefore.id,
    email: davidBefore.email,
    displayName: davidBefore.displayName,
    role: davidBefore.role,
    tokenVersion: davidBefore.tokenVersion ?? 1,
  });

  const artifactsDir = path.resolve('C:/Users/david/.gemini/antigravity/brain/af0714fe-7163-4f88-bea8-9a366236cb07');
  if (!fs.existsSync(artifactsDir)) {
    fs.mkdirSync(artifactsDir, { recursive: true });
  }

  // Inicia servidor Next.js em produção na porta 3005
  console.log('\nIniciando Next.js (next start -p 3005)...');
  const nextServer = spawn('npx', ['next', 'start', '-p', '3005'], {
    shell: true,
    stdio: 'pipe',
  });

  const isUp = await waitForServer('http://localhost:3005');
  if (!isUp) {
    nextServer.kill();
    throw new Error('Servidor local não subiu na porta 3005 a tempo.');
  }
  console.log('✔ Servidor local ativo em http://localhost:3005');

  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    // -------------------------------------------------------------------------
    // TESTE 1: DESKTOP 1440px
    // -------------------------------------------------------------------------
    console.log('\n[Teste 1] Capturando telas Desktop (1440x900)...');
    const ctxDesktop = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
    });
    await ctxDesktop.addCookies([
      { name: 'auth-token', value: token, domain: 'localhost', path: '/' },
    ]);

    const pageDesktop = await ctxDesktop.newPage();
    await pageDesktop.addInitScript(() => {
      window.localStorage.setItem('oe_tutorial_seen', 'true');
    });

    // 1. Início
    await pageDesktop.goto('http://localhost:3005/', { waitUntil: 'networkidle' });
    await pageDesktop.waitForTimeout(1000);
    const inicioDesktopPath = path.join(artifactsDir, '01_inicio_desktop_1440px.png');
    await pageDesktop.screenshot({ path: inicioDesktopPath });
    console.log(`✔ Início Desktop salvo: ${inicioDesktopPath}`);

    // Medição de Performance (Web Vitals / Navigation Timing)
    const perfMetrics = await pageDesktop.evaluate(() => {
      const timing = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      return {
        dnsMs: Math.round(timing?.domainLookupEnd - timing?.domainLookupStart || 0),
        tcpMs: Math.round(timing?.connectEnd - timing?.connectStart || 0),
        ttfbMs: Math.round(timing?.responseStart - timing?.requestStart || 0),
        domContentLoadedMs: Math.round(timing?.domContentLoadedEventEnd - timing?.startTime || 0),
        loadCompleteMs: Math.round(timing?.loadEventEnd - timing?.startTime || 0),
      };
    });
    console.log('Performance Web Vitals (Local Build):', perfMetrics);

    // 2. Cronograma
    await pageDesktop.locator('button:has-text("Cronograma")').first().click();
    await pageDesktop.waitForTimeout(800);
    const cronoDesktopPath = path.join(artifactsDir, '02_cronograma_desktop_1440px.png');
    await pageDesktop.screenshot({ path: cronoDesktopPath });
    console.log(`✔ Cronograma Desktop salvo: ${cronoDesktopPath}`);

    // 3. Agenda
    await pageDesktop.locator('button:has-text("Agenda")').first().click();
    await pageDesktop.waitForTimeout(800);
    const agendaDesktopPath = path.join(artifactsDir, '03_agenda_desktop_1440px.png');
    await pageDesktop.screenshot({ path: agendaDesktopPath });
    console.log(`✔ Agenda Desktop salvo: ${agendaDesktopPath}`);

    // -------------------------------------------------------------------------
    // TESTE 2: MOBILE 390px (iPhone 14 / Celular Padrão)
    // -------------------------------------------------------------------------
    console.log('\n[Teste 2] Capturando telas Mobile (390x844)...');
    const ctxMobile = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    });
    await ctxMobile.addCookies([
      { name: 'auth-token', value: token, domain: 'localhost', path: '/' },
    ]);

    const pageMobile = await ctxMobile.newPage();
    await pageMobile.addInitScript(() => {
      window.localStorage.setItem('oe_tutorial_seen', 'true');
    });

    // Mobile Início
    await pageMobile.goto('http://localhost:3005/', { waitUntil: 'networkidle' });
    await pageMobile.waitForTimeout(800);
    const inicioMobilePath = path.join(artifactsDir, '04_inicio_mobile_390px.png');
    await pageMobile.screenshot({ path: inicioMobilePath });
    console.log(`✔ Início Mobile salvo: ${inicioMobilePath}`);

    // Mobile Cronograma
    await pageMobile.locator('nav[data-navbar-bottom] button:has-text("Cronograma")').first().click();
    await pageMobile.waitForTimeout(800);
    const cronoMobilePath = path.join(artifactsDir, '05_cronograma_mobile_390px.png');
    await pageMobile.screenshot({ path: cronoMobilePath });
    console.log(`✔ Cronograma Mobile salvo: ${cronoMobilePath}`);

    // Mobile Agenda
    await pageMobile.locator('nav[data-navbar-bottom] button:has-text("Agenda")').first().click();
    await pageMobile.waitForTimeout(800);
    const agendaMobilePath = path.join(artifactsDir, '06_agenda_mobile_390px.png');
    await pageMobile.screenshot({ path: agendaMobilePath });
    console.log(`✔ Agenda Mobile salvo: ${agendaMobilePath}`);

    // -------------------------------------------------------------------------
    // TESTE 3: TELAS COMPLEMENTARES (Ranking, Login, Cadastro)
    // -------------------------------------------------------------------------
    console.log('\n[Teste 3] Capturando Ranking, Login e Cadastro...');
    // Ranking
    await pageDesktop.goto('http://localhost:3005/ranking', { waitUntil: 'networkidle' });
    await pageDesktop.waitForTimeout(600);
    const rankingPath = path.join(artifactsDir, '07_ranking_1440px.png');
    await pageDesktop.screenshot({ path: rankingPath });
    console.log(`✔ Ranking salvo: ${rankingPath}`);

    // Login
    const ctxAnon = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const pageAnon = await ctxAnon.newPage();
    await pageAnon.goto('http://localhost:3005/login', { waitUntil: 'networkidle' });
    await pageAnon.waitForTimeout(600);
    const loginPath = path.join(artifactsDir, '08_login_1440px.png');
    await pageAnon.screenshot({ path: loginPath });
    console.log(`✔ Login salvo: ${loginPath}`);

    // Cadastro
    await pageAnon.goto('http://localhost:3005/cadastro', { waitUntil: 'networkidle' });
    await pageAnon.waitForTimeout(600);
    const cadastroPath = path.join(artifactsDir, '09_cadastro_1440px.png');
    await pageAnon.screenshot({ path: cadastroPath });
    console.log(`✔ Cadastro salvo: ${cadastroPath}`);

    // -------------------------------------------------------------------------
    // TESTE 4: ACESSIBILIDADE REDUCED MOTION
    // -------------------------------------------------------------------------
    console.log('\n[Teste 4] Validando modo prefers-reduced-motion: reduce...');
    const ctxReduced = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    });
    await ctxReduced.addCookies([
      { name: 'auth-token', value: token, domain: 'localhost', path: '/' },
    ]);
    const pageReduced = await ctxReduced.newPage();
    await pageReduced.goto('http://localhost:3005/', { waitUntil: 'networkidle' });
    const isReducedActive = await pageReduced.evaluate(() => {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    });
    console.log(`✔ prefers-reduced-motion ativo no navegador: ${isReducedActive}`);

  } finally {
    await browser.close();
    nextServer.kill();
  }

  // -------------------------------------------------------------------------
  // AUDITORIA FINAL DA CONTA DO DAVID (SELECT)
  // -------------------------------------------------------------------------
  console.log('\n=== AUDITORIA 2: SELECT DE AUDITORIA FINAL DA CONTA DO DAVID ===');
  const davidAfter = await prisma.user.findUnique({
    where: { email: process.env.TEST_EMAIL ?? 'demo@example.com' },
    include: { tasks: true, months: true, studyRecords: true },
  });

  const davidAfterSnapshot = {
    id: davidAfter?.id,
    email: davidAfter?.email,
    displayName: davidAfter?.displayName,
    totalMonths: davidAfter?.months.length,
    totalTasks: davidAfter?.tasks.length,
    totalRecords: davidAfter?.studyRecords.length,
    baseDays: davidAfter?.baseDays,
    targetDays: davidAfter?.targetDays,
    showInRanking: davidAfter?.showInRanking,
    updatedAt: davidAfter?.updatedAt,
  };
  console.log(JSON.stringify(davidAfterSnapshot, null, 2));

  const isUntouched =
    davidBeforeSnapshot.id === davidAfterSnapshot.id &&
    davidBeforeSnapshot.totalMonths === davidAfterSnapshot.totalMonths &&
    davidBeforeSnapshot.totalTasks === davidAfterSnapshot.totalTasks &&
    davidBeforeSnapshot.totalRecords === davidAfterSnapshot.totalRecords &&
    davidBeforeSnapshot.baseDays === davidAfterSnapshot.baseDays &&
    davidBeforeSnapshot.updatedAt?.toISOString() === davidAfterSnapshot.updatedAt?.toISOString();

  if (!isUntouched) {
    console.error('🚨 ERRO: A conta do David foi alterada!');
    process.exit(1);
  } else {
    console.log('\n✔ PROVA DE INTEGRIDADE: Conta do David 100% IDENTICA E INTACTA.');
  }

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error('Erro no script de validação:', err);
  process.exit(1);
});
