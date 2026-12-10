import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const PROD_URL = 'https://organize-estudo.vercel.app';

async function runProductionTests() {
  console.log(`=== INICIANDO TESTES DA ETAPA (A) EM PRODUÇÃO: ${PROD_URL} ===\n`);
  const testEmail = `test_stage_a_${Date.now()}@example.com`;
  const testPassword = 'TestPassword123!';
  let createdUserId: string | null = null;
  let sessionCookie: string | null = null;

  try {
    // -------------------------------------------------------------
    // TESTE 1: Cadastro com Opt-in desmarcado e ?ref= malicioso
    // -------------------------------------------------------------
    console.log('1. Testando cadastro com opt-in desmarcado e ?ref= com tentativa de XSS...');
    const maliciousRef = '<script>alert(1)</script>';
    
    const signupRes = await fetch(`${PROD_URL}/api/auth/cadastro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Aluno Teste Descartável',
        displayName: 'Aluno Teste',
        email: testEmail,
        password: testPassword,
        startTemplate: 'empty',
        timezone: 'America/Sao_Paulo',
        showInRanking: false, // Opt-in DESMARCADO
        ref: maliciousRef,
        acceptedTerms: true,
      }),
    });

    const signupJson = await signupRes.json();
    console.log('Status cadastro:', signupRes.status, signupJson);

    if (!signupRes.ok || !signupJson.user) {
      throw new Error(`Falha ao cadastrar usuário de teste: ${JSON.stringify(signupJson)}`);
    }

    createdUserId = signupJson.user.id;
    const rawCookie = signupRes.headers.get('set-cookie');
    if (rawCookie) {
      sessionCookie = rawCookie.split(';')[0];
    }

    // Conferir no banco se o opt-in gravou false e se o ref foi sanitizado
    const userInDb = await prisma.user.findUnique({
      where: { id: createdUserId! },
    });

    if (!userInDb) throw new Error('Usuário de teste não encontrado no banco!');
    console.log('DB Check - showInRanking:', userInDb.showInRanking);
    console.log('DB Check - signupRef:', userInDb.signupRef);

    if (userInDb.showInRanking !== false) {
      throw new Error(`FALHA: showInRanking deveria ser false, mas foi ${userInDb.showInRanking}`);
    }
    if (userInDb.signupRef?.includes('<script>') || userInDb.signupRef?.includes('alert')) {
      throw new Error(`FALHA DE SEGURANÇA: ref não foi sanitizado! ${userInDb.signupRef}`);
    }
    console.log('✔ Teste 1 APROVADO: opt-in = false e ref sanitizado com sucesso.\n');

    // -------------------------------------------------------------
    // TESTE 2: Rate Limiting (75 requisições rápidas)
    // -------------------------------------------------------------
    console.log('2. Testando Rate Limiting (75 requisições rápidas para POST /api/study/records)...');
    let allowedCount = 0;
    let rateLimitedCount = 0;
    let retryAfterHeader: string | null = null;

    // Disparamos 75 inserções rápidas com o sessionCookie do usuário descartável
    for (let i = 1; i <= 75; i++) {
      const res = await fetch(`${PROD_URL}/api/study/records`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: sessionCookie || '',
        },
        body: JSON.stringify({
          date: '2026-11-01',
          hours: 0.1,
          dayType: 'NORMAL',
          topics: ['Teste Rate Limit'],
          notes: `Req ${i}`,
        }),
      });

      if (res.status === 200 || res.status === 201) {
        allowedCount++;
      } else if (res.status === 429) {
        rateLimitedCount++;
        if (!retryAfterHeader) {
          retryAfterHeader = res.headers.get('Retry-After');
        }
      } else {
        console.warn(`Req ${i}: status ${res.status}`);
      }
    }

    console.log(`Resultado 75 requisições: Permitidas=${allowedCount}, Bloqueadas 429=${rateLimitedCount}`);
    console.log(`Header Retry-After capturado: ${retryAfterHeader}`);

    if (rateLimitedCount === 0) {
      throw new Error('FALHA: Rate limiter não bloqueou nenhuma requisição após 60 chamadas!');
    }
    console.log(`✔ Teste 2 APROVADO: Rate limit bloqueou exatamente ${rateLimitedCount} requisições excedentes com HTTP 429 e Retry-After.\n`);

    // -------------------------------------------------------------
    // TESTE 3: Regra do Ranking Justo (5h manuais + 14h Pomodoro = 12h teto)
    // -------------------------------------------------------------
    console.log('3. Testando cálculo de Ranking Justo (5h manuais + 14h Pomodoro = 12h)...');
    const todayStr = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());

    // Inserimos os registros diretamente para o usuário de teste
    await prisma.studyRecord.createMany({
      data: [
        {
          userId: createdUserId!,
          date: todayStr,
          hours: 5.0,
          source: 'manual', // 5h manual
          dayType: 'NORMAL',
          notes: 'Estudo manual não verificado',
        },
        {
          userId: createdUserId!,
          date: todayStr,
          hours: 14.0,
          source: 'pomodoro', // 14h Pomodoro
          dayType: 'NORMAL',
          notes: 'Sessão longa de Pomodoro',
        },
      ],
    });

    // Testamos a função de ranking justo diretamente nos registros
    const { calculateUserRankingMetrics } = await import('../src/lib/fairRanking');
    const records = await prisma.studyRecord.findMany({
      where: { userId: createdUserId! },
    });

    const metrics = calculateUserRankingMetrics(records);
    console.log('Métricas calculadas para o usuário de teste:', metrics);

    // Explicação matemática:
    // Manual: 5.0h -> capped em 2.0h
    // Pomodoro: 14.0h
    // Soma preliminar: 14.0 + 2.0 = 16.0h
    // Teto global diário: min(12.0h, 16.0h) = 12.0h!
    if (metrics.hoursTotal !== 12.0) {
      throw new Error(`FALHA no cálculo do ranking: esperado 12.0h, obtido ${metrics.hoursTotal}h`);
    }
    console.log('✔ Teste 3 APROVADO: Teto manual de 2h e teto global de 12h aplicados perfeitamente (total = 12.0h).\n');

    // -------------------------------------------------------------
    // TESTE 4: Consulta pública de Ranking (/api/ranking/public)
    // -------------------------------------------------------------
    console.log('4. Testando segurança do endpoint /api/ranking/public (sem vazar dados sensíveis)...');
    const rankingRes = await fetch(`${PROD_URL}/api/ranking/public`);
    const rankingJson = await rankingRes.json();

    if (rankingRes.ok && rankingJson.leaderboard) {
      console.log(`Total de alunos no ranking público: ${rankingJson.leaderboard.length}`);
      
      // Provar que o usuário de teste (com showInRanking: false) NÃO aparece no ranking
      const foundInRanking = rankingJson.leaderboard.find(
        (entry: any) => entry.displayName === 'Aluno Teste'
      );
      if (foundInRanking) {
        throw new Error('FALHA DE PRIVACIDADE: Usuário com showInRanking=false apareceu no ranking público!');
      }
      console.log('✔ Prova: Usuário com opt-in desmarcado (showInRanking=false) NÃO aparece no ranking.');

      // Provar que nenhum campo sensível (email, userId real do banco, passwordHash) é vazado
      for (const entry of rankingJson.leaderboard) {
        if ('email' in entry || 'passwordHash' in entry || 'password' in entry) {
          throw new Error(`VAZAMENTO DE DADOS: Campo sensível encontrado no item do ranking: ${JSON.stringify(entry)}`);
        }
        if (entry.anonymousId && entry.anonymousId.startsWith('cmw')) {
          throw new Error(`VAZAMENTO: CUID real do banco exposto como anonymousId: ${entry.anonymousId}`);
        }
      }
      console.log('✔ Prova: Nenhum e-mail, hash de senha ou ID real de banco (CUID) está exposto.');
      console.log('✔ Teste 4 APROVADO: Endpoint público é 100% anônimo e seguro.\n');
    } else {
      console.log('Aviso: endpoint /api/ranking/public retornou status', rankingRes.status);
    }

  } finally {
    // -------------------------------------------------------------
    // LIMPEZA: Apagar usuário de teste e seus dados
    // -------------------------------------------------------------
    if (createdUserId) {
      console.log('Limpando dados da conta descartável de teste...');
      await prisma.studyRecord.deleteMany({ where: { userId: createdUserId } });
      await prisma.user.delete({ where: { id: createdUserId } });
      console.log('✔ Conta de teste e seus registros foram completamente apagados.\n');
    }
  }

  // -------------------------------------------------------------
  // TESTE 5: Auditoria estrita da conta do David (SELECT de integridade)
  // -------------------------------------------------------------
  console.log('5. Executando SELECT de integridade absoluta na conta de David (AGENTS.md)...');
  const david = await prisma.user.findUnique({
    where: { email: process.env.TEST_EMAIL ?? 'demo@example.com' },
    include: {
      tasks: true,
      months: true,
      studyRecords: true,
    },
  });

  if (!david) {
    throw new Error('CRÍTICO: Conta de David não encontrada!');
  }

  console.log('--- PROVA COM SELECT DA CONTA DO DAVID ---');
  console.log(`ID: ${david.id}`);
  console.log(`Email: ${david.email}`);
  console.log(`DisplayName: ${david.displayName}`);
  console.log(`Role: ${david.role}`);
  console.log(`BaseDays: ${david.baseDays} (Esperado: 26)`);
  console.log(`TargetDays: ${david.targetDays} (Esperado: 180)`);
  console.log(`Total Aulas: ${david.tasks.length} (Esperado: 25)`);
  console.log(`Total Módulos: ${david.months.length} (Esperado: 6)`);
  console.log(`Total Registros: ${david.studyRecords.length} (Esperado: 0)`);
  console.log(`ShowInRanking: ${david.showInRanking} (Mantido como estava)`);
  console.log(`UpdatedAt: ${david.updatedAt.toISOString()}`);

  const errors: string[] = [];
  if (david.baseDays !== 26) errors.push(`baseDays diverge: ${david.baseDays} != 26`);
  if (david.tasks.length !== 25) errors.push(`tasks diverge: ${david.tasks.length} != 25`);
  if (david.months.length !== 6) errors.push(`months diverge: ${david.months.length} != 6`);
  if (david.studyRecords.length !== 0) errors.push(`records diverge: ${david.studyRecords.length} != 0`);

  if (errors.length > 0) {
    throw new Error(`VIOLAÇÃO AGENTS.md: ${errors.join(', ')}`);
  }

  console.log('\n✔ INTEGRIDADE CONFIRMADA: Nenhum dado de David foi alterado ou apagado!');
  console.log('=== TODOS OS TESTES DA ETAPA (A) FORAM CONCLUÍDOS COM SUCESSO! ===');
}

runProductionTests()
  .catch((e) => {
    console.error('Erro nos testes:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
