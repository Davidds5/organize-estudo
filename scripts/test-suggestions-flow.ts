import { chromium } from 'playwright';
import { prisma } from '../src/lib/prisma';
import { signSessionToken } from '../src/lib/auth';

async function runTest() {
  console.log('=== TESTE E2E: SUGESTÕES DA TRILHA & REGRA DA TELA SÓ MOSTRA O QUE ESTÁ SALVO ===');

  const testEmail = `test_sug_${Date.now()}@exemplo.com`;
  console.log('1. Criando conta descartável com 2 tarefas no servidor:', testEmail);

  const testUser = await prisma.user.create({
    data: {
      name: 'Aluno Teste',
      displayName: 'AlunoSug',
      email: testEmail,
      passwordHash: 'dummy',
      baseDays: 0,
      targetDays: 180,
    },
  });

  const month1 = await prisma.studyMonth.create({
    data: {
      userId: testUser.id,
      month: 1,
      title: 'Módulo 1: JavaScript Básico ao Avançado',
      subtitle: 'Fundamentos & Lógica',
      weeks: 'Semanas 1 a 4',
      focus: 'JavaScript',
      milestone: 'Domínio de JS',
    },
  });

  // Insere exatamente 2 aulas no banco (igual a conta de David)
  const task1 = await prisma.studyTask.create({
    data: {
      id: `task-js-57-64_${testUser.id}`,
      userId: testUser.id,
      month: 1,
      week: 1,
      category: 'javascript',
      title: 'Aulas 57 a 64: Estruturas de Repetição & Lógica',
      description: 'Estruturas de repetição',
      status: 'pending',
      order: 1,
      estimatedHours: 4,
      spentHours: 0,
      isCustom: false,
      userEdited: true,
    },
  });

  const task2 = await prisma.studyTask.create({
    data: {
      id: `task-js-65-66_${testUser.id}`,
      userId: testUser.id,
      month: 1,
      week: 1,
      category: 'javascript',
      title: 'Aulas 65 e 66: Temporizadores & Event Loop',
      description: 'setTimeout e setInterval',
      status: 'pending',
      order: 2,
      estimatedHours: 2,
      spentHours: 0,
      isCustom: false,
      userEdited: true,
    },
  });

  const dbTasksBefore = await prisma.studyTask.count({ where: { userId: testUser.id } });
  console.log(`Tarefas no banco antes do teste: ${dbTasksBefore} (esperado 2)`);
  if (dbTasksBefore !== 2) throw new Error('Falha no setup de tarefas');

  const token = await signSessionToken({
    userId: testUser.id,
    email: testUser.email,
    displayName: testUser.displayName,
    role: testUser.role,
    tokenVersion: testUser.tokenVersion || 1,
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

  console.log('2. Navegando para o Cronograma...');
  await page.click('button:has-text("Cronograma")');
  await page.waitForTimeout(1000);

  // Verifica que a lista principal tem APENAS 2 aulas
  const mainLessonRows = await page.locator('[data-orientation="portrait"], .divide-y > div.relative').count();
  console.log(`Aulas visíveis na lista principal: ${mainLessonRows}`);

  // Verifica a seção "Sugestões da trilha"
  const suggestionsHeader = await page.locator('text=Sugestões da trilha').first();
  const isSugVisible = await suggestionsHeader.isVisible();
  console.log('Seção "Sugestões da trilha" visível?', isSugVisible);
  if (!isSugVisible) throw new Error('Seção de sugestões não visível');

  const addButtons = page.locator('button:has-text("Adicionar à minha trilha")');
  const initialSugCount = await addButtons.count();
  console.log(`Quantidade de sugestões disponíveis: ${initialSugCount} (esperado 5)`);
  if (initialSugCount !== 5) throw new Error(`Esperado 5 sugestões, encontrado ${initialSugCount}`);

  console.log('3. Clicando em "Adicionar à minha trilha" na primeira sugestão...');
  const [response] = await Promise.all([
    page.waitForResponse((r) => r.url().includes('/api/study/tasks') && r.request().method() === 'POST'),
    addButtons.first().click(),
  ]);
  console.log(`Resposta do POST /api/study/tasks: ${response.status()}`);
  if (response.status() !== 201) {
    const errText = await response.text();
    console.error('Erro no POST:', errText);
  }
  await page.waitForTimeout(1000);

  // Verifica banco de dados após o clique
  const dbTasksAfterAdd = await prisma.studyTask.count({ where: { userId: testUser.id } });
  console.log(`Tarefas no banco após o clique: ${dbTasksAfterAdd} (esperado 3)`);
  if (dbTasksAfterAdd !== 3) throw new Error(`Esperado 3 tarefas no banco, encontrado ${dbTasksAfterAdd}`);

  const remainingSugCount = await addButtons.count();
  console.log(`Sugestões restantes na tela: ${remainingSugCount} (esperado 4)`);
  if (remainingSugCount !== 4) throw new Error(`Esperado 4 sugestões, encontrado ${remainingSugCount}`);

  console.log('4. Recarregando a página (F5)...');
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  await page.click('button:has-text("Cronograma")');
  await page.waitForTimeout(1000);

  const sugCountAfterReload = await addButtons.count();
  console.log(`Sugestões após recarregar: ${sugCountAfterReload} (esperado 4)`);
  if (sugCountAfterReload !== 4) throw new Error(`Esperado 4 sugestões após reload, encontrado ${sugCountAfterReload}`);

  const dbTasksAfterReload = await prisma.studyTask.count({ where: { userId: testUser.id } });
  console.log(`Tarefas no banco após reload: ${dbTasksAfterReload} (esperado 3)`);
  if (dbTasksAfterReload !== 3) throw new Error(`Esperado 3 tarefas no banco após reload, encontrado ${dbTasksAfterReload}`);

  console.log('5. Limpando dados da conta descartável...');
  await prisma.studySubtask.deleteMany({ where: { task: { userId: testUser.id } } });
  await prisma.studyTask.deleteMany({ where: { userId: testUser.id } });
  await prisma.studyMonth.deleteMany({ where: { userId: testUser.id } });
  await prisma.user.delete({ where: { id: testUser.id } });
  console.log('Conta descartável removida com sucesso!');

  console.log('6. Verificando integridade da conta de David...');
  const david = await prisma.user.findUnique({
    where: { email: process.env.TEST_EMAIL ?? 'demo@example.com' },
    include: { tasks: true, months: true },
  });
  console.log(`David: ${david?.tasks.length} tarefas, ${david?.months.length} módulos, baseDays ${david?.baseDays}`);
  if (david?.tasks.length !== 25) throw new Error('Conta de David foi alterada!');

  await browser.close();
  console.log('✅ TESTE CONCLUÍDO COM 100% DE SUCESSO!');
}

runTest().catch((err) => {
  console.error('❌ Falha no teste:', err);
  process.exit(1);
});
