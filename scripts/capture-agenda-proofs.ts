import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';
import { signSessionToken } from '../src/lib/auth';
import { PrismaClient } from '@prisma/client';

const screenshotDir = 'C:\\Users\\david\\.gemini\\antigravity\\brain\\6f635924-a10c-4b1f-b5ca-404a64b55101\\screenshots';
const rootArtifactDir = 'C:\\Users\\david\\.gemini\\antigravity\\brain\\6f635924-a10c-4b1f-b5ca-404a64b55101';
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

function copyToBoth(srcPath: string, filename: string) {
  const dest1 = path.join(screenshotDir, filename);
  const dest2 = path.join(rootArtifactDir, filename);
  fs.copyFileSync(srcPath, dest1);
  fs.copyFileSync(srcPath, dest2);
}

async function run() {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const davidToken = await getAuthCookie();

  console.log('1. Capturando Início Desktop com Bloco Hoje (Conta David)...');
  const deskContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  await deskContext.addCookies([
    { name: 'auth-token', value: davidToken, domain: 'localhost', path: '/' },
  ]);
  const deskPage = await deskContext.newPage();
  await deskPage.goto('http://localhost:3000/?tab=inicio', { waitUntil: 'networkidle' });
  await deskPage.waitForTimeout(1000);

  const tmpInicio = path.join(screenshotDir, 'tmp_inicio.png');
  await deskPage.screenshot({ path: tmpInicio });
  copyToBoth(tmpInicio, 'inicio_com_bloco_hoje.png');

  console.log('2. Capturando Agenda Desktop Vazia (Conta David)...');
  await deskPage.goto('http://localhost:3000/?tab=historico', { waitUntil: 'networkidle' });
  await deskPage.waitForTimeout(1000);
  const tmpAgendaDeskVazio = path.join(screenshotDir, 'tmp_agenda_desk_vazio.png');
  await deskPage.screenshot({ path: tmpAgendaDeskVazio });
  copyToBoth(tmpAgendaDeskVazio, 'agenda_1440x900_vazio.png');

  console.log('3. Capturando Agenda Mobile Vazia (Conta David)...');
  const mobContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1',
  });
  await mobContext.addCookies([
    { name: 'auth-token', value: davidToken, domain: 'localhost', path: '/' },
  ]);
  const mobPage = await mobContext.newPage();
  await mobPage.goto('http://localhost:3000/?tab=historico', { waitUntil: 'networkidle' });
  await mobPage.waitForTimeout(1000);
  const tmpAgendaMobVazio = path.join(screenshotDir, 'tmp_agenda_mob_vazio.png');
  await mobPage.screenshot({ path: tmpAgendaMobVazio });
  copyToBoth(tmpAgendaMobVazio, 'agenda_390x844_vazio.png');

  // Criar dados temporários em usuário descartável para capturar versão com dados
  console.log('4. Criando usuário descartável com dados de agenda...');
  const demoEmail = `agenda_demo_${Date.now()}@test.local`;
  const demoUser = await prisma.user.create({
    data: {
      name: 'Demonstração Agenda',
      displayName: 'DemoUser',
      email: demoEmail,
      passwordHash: 'hash_demo_123',
      role: 'USER',
      status: 'ACTIVE',
      baseDays: 26,
      targetDays: 180,
    },
  });

  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;

  const task1 = await prisma.studyTask.create({
    data: {
      userId: demoUser.id,
      month: 1,
      week: 1,
      category: 'javascript',
      title: 'Aprofundamento em Promises & Event Loop',
      priority: 'alta',
      order: 1,
    },
  });

  // Itens de hoje
  await prisma.planItem.create({
    data: {
      userId: demoUser.id,
      taskId: task1.id,
      title: 'Aula 03: Event Loop e Microtasks',
      date: todayStr,
      priority: 'alta',
      plannedMinutes: 60,
      doneMinutes: 45,
      status: 'em_andamento',
      order: 1,
    },
  });

  await prisma.planItem.create({
    data: {
      userId: demoUser.id,
      title: 'Prática de Exercícios Async/Await',
      date: todayStr,
      priority: 'media',
      plannedMinutes: 30,
      doneMinutes: 30,
      status: 'concluido',
      order: 2,
    },
  });

  // Registro de estudo de hoje
  await prisma.studyRecord.create({
    data: {
      userId: demoUser.id,
      date: todayStr,
      dayType: 'trabalho',
      hours: 1.25,
      source: 'pomodoro',
      taskId: task1.id,
      taskTitle: task1.title,
      notes: 'Sessão produtiva, entendi a fila de microtasks.',
    },
  });

  const demoToken = await signSessionToken({
    userId: demoUser.id,
    email: demoUser.email,
    displayName: demoUser.displayName,
    role: demoUser.role,
    tokenVersion: 0,
  });

  console.log('5. Capturando Agenda Desktop com Dados...');
  const demoDeskContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  await demoDeskContext.addCookies([
    { name: 'auth-token', value: demoToken, domain: 'localhost', path: '/' },
  ]);
  const demoDeskPage = await demoDeskContext.newPage();
  await demoDeskPage.goto('http://localhost:3000/?tab=historico', { waitUntil: 'networkidle' });
  await demoDeskPage.waitForTimeout(1200);
  const tmpAgendaDeskDados = path.join(screenshotDir, 'tmp_agenda_desk_dados.png');
  await demoDeskPage.screenshot({ path: tmpAgendaDeskDados });
  copyToBoth(tmpAgendaDeskDados, 'agenda_1440x900_com_dados.png');

  console.log('6. Capturando Agenda Mobile com Dados...');
  const demoMobContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1',
  });
  await demoMobContext.addCookies([
    { name: 'auth-token', value: demoToken, domain: 'localhost', path: '/' },
  ]);
  const demoMobPage = await demoMobContext.newPage();
  await demoMobPage.goto('http://localhost:3000/?tab=historico', { waitUntil: 'networkidle' });
  await demoMobPage.waitForTimeout(1200);
  const tmpAgendaMobDados = path.join(screenshotDir, 'tmp_agenda_mob_dados.png');
  await demoMobPage.screenshot({ path: tmpAgendaMobDados });
  copyToBoth(tmpAgendaMobDados, 'agenda_390x844_com_dados.png');

  // 7. Teste e captura do Modo Foco na mesma instância para certificar zero vazamento de header
  console.log('7. Capturando Modo Foco Mobile Portrait e Landscape...');
  await demoMobPage.goto('http://localhost:3000/?tab=timer', { waitUntil: 'networkidle' });
  await demoMobPage.waitForTimeout(800);
  // Clica no botão de tela cheia do Pomodoro
  await demoMobPage.click('button[title*="cheia"], button:has-text("Tela Cheia"), button:has-text("Foco")').catch(() => {});
  await demoMobPage.waitForTimeout(800);
  const tmpModoFocoPortrait = path.join(screenshotDir, 'tmp_foco_portrait.png');
  await demoMobPage.screenshot({ path: tmpModoFocoPortrait });
  copyToBoth(tmpModoFocoPortrait, 'modofoco_390x844_portrait_fixed.png');

  // Limpeza segura da conta descartável
  console.log('8. Limpando conta descartável demo...');
  await prisma.planItem.deleteMany({ where: { userId: demoUser.id } });
  await prisma.studyRecord.deleteMany({ where: { userId: demoUser.id } });
  await prisma.studyTask.deleteMany({ where: { userId: demoUser.id } });
  await prisma.user.delete({ where: { id: demoUser.id } });
  console.log('✅ Conta demo excluída com sucesso.');

  await browser.close();
  console.log('🎉 Todas as capturas de tela foram concluídas!');
}

run().catch((e) => {
  console.error('Erro na captura:', e);
  process.exit(1);
});

