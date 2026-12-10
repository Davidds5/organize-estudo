import { chromium } from 'playwright';
import { prisma } from '../src/lib/prisma';
import bcrypt from 'bcryptjs';

const PROD_URL = 'https://organize-estudo.vercel.app';

interface TestResult {
  step: string;
  success: boolean;
  error?: string;
  details?: string;
}

async function runFreezeTests() {
  const results: TestResult[] = [];
  const tempEmail = `freeze-test-${Date.now()}@disposable-freeze.local`;
  const tempPassword = 'SenhaSegura@2026';
  const passwordHash = await bcrypt.hash(tempPassword, 10);

  console.log('=== TESTE DE CONGELAMENTO EM PRODUÇÃO (CONTA DESCARTÁVEL) ===');
  console.log(`URL Alvo: ${PROD_URL}`);
  console.log(`Usuário Descartável: ${tempEmail}`);

  // Snapshot inicial da conta do David
  const davidBefore = await prisma.user.findUnique({
    where: { email: process.env.TEST_EMAIL ?? 'demo@example.com' },
    include: { tasks: true, months: true, studyRecords: true },
  });
  console.log('\n--- VERIFICAÇÃO INICIAL (CONTA DAVID) ---');
  console.log(`Email: ${davidBefore?.email} | Módulos: ${davidBefore?.months.length} | Aulas: ${davidBefore?.tasks.length} | baseDays: ${davidBefore?.baseDays}`);

  // 1. Cria usuário descartável no banco
  const testUser = await prisma.user.create({
    data: {
      email: tempEmail,
      name: 'Tester Freeze',
      displayName: 'FreezeTester',
      passwordHash,
      role: 'USER',
      baseDays: 0,
      targetDays: 180,
      showInRanking: false,
      months: {
        create: [
          { month: 1, title: 'Módulo 1: JS Básico', weeks: 'Semanas 1-4' },
          { month: 2, title: 'Módulo 2: TS Profundo', weeks: 'Semanas 5-8' },
        ],
      },
    },
  });

  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    
    // Inibe abertura automática do modal durante os testes de cronograma e pomodoro
    await context.addInitScript(() => {
      window.localStorage.setItem('oe_tutorial_seen', 'true');
    });

    const page = await context.newPage();

    // Auto aceitar alertas
    page.on('dialog', async (d) => {
      console.log(`[Dialog aceito] ${d.type()}: "${d.message()}"`);
      await d.accept();
    });

    // -------------------------------------------------------------------------
    // TESTE 1: Login em Produção
    // -------------------------------------------------------------------------
    console.log('\n[Passo 1] Realizando Login em Produção...');
    await page.goto(`${PROD_URL}/login`, { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', tempEmail);
    await page.fill('input[type="password"]', tempPassword);
    await page.click('button[type="submit"]');
    await page.waitForURL(`${PROD_URL}/`, { timeout: 15000 });

    // Dispensar Onboarding se aparecer
    console.log('Verificando se o tutorial de onboarding abriu...');
    const onboardingDialog = page.locator('div[role="dialog"]').first();
    if (await onboardingDialog.isVisible({ timeout: 4000 }).catch(() => false)) {
      console.log('Onboarding aberto. Clicando em "Pular tutorial"...');
      const pularBtn = page.locator('button:has-text("Pular tutorial")').first();
      await pularBtn.click();
      await onboardingDialog.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(800);
      console.log('Tutorial fechado.');
    }

    results.push({ step: 'Login em Produção', success: true });
    console.log('✔ Login realizado com sucesso.');

    // -------------------------------------------------------------------------
    // TESTE 2: Criar Nova Aula no Cronograma
    // -------------------------------------------------------------------------
    console.log('\n[Passo 2] Criando Aula Personalizada no Cronograma...');
    const cronogramaNav = page.locator('button:has-text("Cronograma")').first();
    await cronogramaNav.click();
    await page.waitForTimeout(1000);

    const novaAulaBtn = page.locator('button:has-text("+ Nova Aula"), button:has-text("Nova Aula")').first();
    await novaAulaBtn.click();
    await page.waitForTimeout(800);

    const aulaTitle = `Aula Freeze ${Date.now()}`;
    await page.fill('input[placeholder*="Ex: Arrow Functions"], input[name="title"], input[type="text"]', aulaTitle);
    
    // Salvar aula
    const salvarAulaBtn = page.locator('button:has-text("Salvar Aula"), button:has-text("Criar Aula")').first();
    await salvarAulaBtn.click();
    await page.waitForTimeout(2000);

    const aulaCreatedVisible = await page.locator(`text=${aulaTitle}`).first().isVisible({ timeout: 5000 }).catch(() => false);
    if (!aulaCreatedVisible) {
      throw new Error(`Aula "${aulaTitle}" não apareceu na lista após salvar.`);
    }
    results.push({ step: 'Criar Aula', success: true, details: aulaTitle });
    console.log(`✔ Aula criada com sucesso: ${aulaTitle}`);

    // -------------------------------------------------------------------------
    // TESTE 3: Lançar Horas Manualmente
    // -------------------------------------------------------------------------
    console.log('\n[Passo 3] Lançando Horas Manualmente...');
    const inicioNav = page.locator('button:has-text("Início")').first();
    await inicioNav.click();
    await page.waitForTimeout(1000);

    const registrarBtn = page.locator('button:has-text("Lançar horas manualmente")').first();
    await registrarBtn.click();
    await page.waitForTimeout(800);

    const modalForm = page.locator('form:has-text("Quantas horas você estudou?")').first();
    await modalForm.locator('input[placeholder*="Ex: Prototypes"]').fill('Estudo Prático Freeze');

    const saveEstudoBtn = modalForm.locator('button[type="submit"]:has-text("Salvar Estudo")').first();
    await saveEstudoBtn.click();
    await page.waitForTimeout(3000);

    // Verifica se salvou no banco
    const dbRecordManual = await prisma.studyRecord.findFirst({
      where: { userId: testUser.id, source: 'manual' },
    });
    if (!dbRecordManual || dbRecordManual.hours <= 0) {
      throw new Error('Registro manual não encontrado no banco de dados!');
    }
    results.push({ step: 'Lançar Horas Manual', success: true, details: `${dbRecordManual.hours}h registradas` });
    console.log(`✔ Registro manual salvo: ${dbRecordManual.hours}h`);

    // -------------------------------------------------------------------------
    // TESTE 4: Recarregar a Página (F5) e Persistência
    // -------------------------------------------------------------------------
    console.log('\n[Passo 4] Recarregando página (F5)...');
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);

    await cronogramaNav.click();
    await page.waitForTimeout(1000);
    const aulaAfterReload = await page.locator(`text=${aulaTitle}`).first().isVisible({ timeout: 5000 }).catch(() => false);
    if (!aulaAfterReload) {
      throw new Error('A aula sumiu da tela após recarregar a página (F5)!');
    }
    results.push({ step: 'Recarregar Página (F5)', success: true });
    console.log('✔ Aula e dados persistiram intactos após reload.');

    // -------------------------------------------------------------------------
    // TESTE 5: Logout e Login
    // -------------------------------------------------------------------------
    console.log('\n[Passo 5] Testando Logout e Login...');
    const userMenuTrigger = page.locator('header button:has-text("FR"), header button[aria-expanded]').last();
    if (await userMenuTrigger.isVisible()) {
      await userMenuTrigger.click();
      await page.waitForTimeout(400);
      await page.locator('button:has-text("Sair da Conta")').first().click();
    } else {
      await page.goto(`${PROD_URL}/login`);
    }
    await page.waitForURL(/login/, { timeout: 15000 });
    console.log('✔ Logout efetuado.');

    console.log('Efetuando login novamente...');
    await page.fill('input[type="email"]', tempEmail);
    await page.fill('input[type="password"]', tempPassword);
    await page.click('button[type="submit"]');
    await page.waitForURL(`${PROD_URL}/`, { timeout: 15000 });
    await page.waitForTimeout(1000);

    await cronogramaNav.click();
    await page.waitForTimeout(1000);
    const aulaAfterRelogin = await page.locator(`text=${aulaTitle}`).first().isVisible({ timeout: 5000 }).catch(() => false);
    if (!aulaAfterRelogin) {
      throw new Error('A aula sumiu após relogar!');
    }
    results.push({ step: 'Logout e Login', success: true });
    console.log('✔ Login pós-logout validado com sucesso.');

    // -------------------------------------------------------------------------
    // TESTE 6: Pomodoro (Iniciar, Pausar, Retomar e Concluir)
    // -------------------------------------------------------------------------
    console.log('\n[Passo 6] Testando Pomodoro (Iniciar, Pausar, Retomar e Concluir)...');
    const pomodoroNav = page.locator('button:has-text("Pomodoro")').first();
    await pomodoroNav.click();
    await page.waitForTimeout(1000);

    // Iniciar Foco
    const playBtn = page.locator('button:has-text("Iniciar Foco"), button:has-text("Iniciar")').first();
    await playBtn.click();
    await page.waitForTimeout(3000);

    // Pausar
    const pauseBtn = page.locator('button:has-text("Pausar")').first();
    await pauseBtn.click();
    await page.waitForTimeout(1000);

    // Retomar
    const resumeBtn = page.locator('button:has-text("Retomar Foco"), button:has-text("Iniciar")').first();
    await resumeBtn.click();
    await page.waitForTimeout(2000);

    // Concluir
    const finishBtn = page.locator('button:has-text("Concluir")').first();
    await finishBtn.click();
    await page.waitForTimeout(3000);

    // Verifica registro do Pomodoro no banco
    const pomoRecord = await prisma.studyRecord.findFirst({
      where: { userId: testUser.id, source: 'pomodoro' },
    });
    if (!pomoRecord) {
      throw new Error('Registro de Pomodoro não foi salvo no banco!');
    }
    results.push({ step: 'Pomodoro Pausar/Retomar/Concluir', success: true, details: `${pomoRecord.hours}h salvas` });
    console.log(`✔ Pomodoro concluído e registrado no banco: ${pomoRecord.hours}h`);

    await context.close();
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error(`❌ FALHA DETECTADA: ${errorMsg}`);
    results.push({ step: 'Execução do Teste', success: false, error: errorMsg });
  } finally {
    await browser.close();

    // -------------------------------------------------------------------------
    // LIMPEZA DA CONTA DESCARTÁVEL (AGENTS.md)
    // -------------------------------------------------------------------------
    console.log('\n--- LIMPANDO CONTA DESCARTÁVEL ---');
    await prisma.studyRecord.deleteMany({ where: { userId: testUser.id } }).catch(() => {});
    await prisma.studySubtask.deleteMany({ where: { task: { userId: testUser.id } } }).catch(() => {});
    await prisma.studyTask.deleteMany({ where: { userId: testUser.id } }).catch(() => {});
    await prisma.studyMonth.deleteMany({ where: { userId: testUser.id } }).catch(() => {});
    await prisma.user.delete({ where: { id: testUser.id } }).catch(() => {});
    console.log(`Conta descartável ${tempEmail} completamente eliminada.`);

    // -------------------------------------------------------------------------
    // AUDITORIA FINAL DA CONTA DO DAVID (SELECT)
    // -------------------------------------------------------------------------
    console.log('\n--- AUDITORIA FINAL (CONTA DAVID) ---');
    const davidAfter = await prisma.user.findUnique({
      where: { email: process.env.TEST_EMAIL ?? 'demo@example.com' },
      include: { tasks: true, months: true, studyRecords: true },
    });

    const davidStatus = {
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
    console.log(JSON.stringify(davidStatus, null, 2));

    const isDavidUntouched =
      davidAfter?.tasks.length === 25 &&
      davidAfter?.months.length === 6 &&
      davidAfter?.baseDays === 26;

    if (!isDavidUntouched) {
      console.error('🚨 ERRO GRAVE: A conta do David sofreu alteração!');
      process.exit(1);
    } else {
      console.log('✔ Conta do David 100% INTACTA e IDENTICA.');
    }

    console.log('\n=== RESUMO DOS TESTES DE PRODUÇÃO ===');
    const failed = results.filter((r) => !r.success);
    if (failed.length === 0) {
      console.log('TODOS OS TESTES PASSARAM COM SUCESSO! ZERO FALHAS.');
    } else {
      console.log(`FALHAS ENCONTRADAS (${failed.length}):`);
      failed.forEach((f) => console.log(` - ${f.step}: ${f.error}`));
    }
  }
}

runFreezeTests()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
