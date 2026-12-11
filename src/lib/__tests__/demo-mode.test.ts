import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { decodeJwt } from 'jose';

const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/')) {
      return nextResolve(new URL(`../../${specifier.slice(2)}.ts`, import.meta.url).href, context);
    }
    if (specifier === 'next/headers' || specifier === 'next/server') {
      return nextResolve(`${specifier}.js`, context);
    }
    if (specifier === '../demo-fixtures' || specifier === '../sync-queue' ||
        specifier === '../auth' || specifier === '../../middleware' ||
        specifier === './lib/demo-session' || specifier === './demo-session' ||
        specifier === './legal-config') {
      return nextResolve(`${specifier}.ts`, context);
    }
    return nextResolve(specifier, context);
  },
});

const { getDemoUser, getDemoMonths, getDemoTasks, getDemoRecords, getDemoPlanItems, getDemoPreference, getDemoCurriculumSummary } =
  await import('../demo-fixtures');
const { syncQueue } = await import('../sync-queue');
const { signDemoSessionToken, signSessionToken, verifySessionToken } = await import('../auth');
const { middleware } = await import('../../middleware');
const { NextRequest } = await import('next/server');
hooks.deregister();

test('the demo JWT verifies with limited privileges and a two-hour lifetime', async () => {
  const token = await signDemoSessionToken();
  const payload = await verifySessionToken(token);
  assert.equal(payload?.userId, 'demo-visitor');
  assert.equal(payload?.email, 'demo@organizeestudo.local');
  assert.equal(payload?.role, 'USER');
  assert.equal(payload?.isDemo, true);
  assert.equal(payload?.tokenVersion, undefined);
  const { exp, iat } = decodeJwt(token);
  assert.equal(Number(exp) - Number(iat), 7200);
  assert.equal(await verifySessionToken(`${token}.invalid`), null);
});

test('demo mutations are blocked before public routes and admin responds with 404', async () => {
  const token = await signDemoSessionToken();
  const request = (path: string, method = 'GET', cookie = token, origin = 'https://demo.example') =>
    new NextRequest(`https://demo.example${path}`, {
      method,
      headers: { cookie: `auth-token=${cookie}`, host: 'demo.example', origin },
    });

  for (const path of ['/api/study/tasks', '/api/auth/cadastro', '/api/auth/login',
    '/api/auth/forgot-password', '/api/auth/reset-password']) {
    const response = await middleware(request(path, 'POST'));
    assert.equal(response.status, 403);
    assert.equal((await response.json()).isDemo, true);
  }
  for (const method of ['PUT', 'PATCH', 'DELETE']) {
    assert.equal((await middleware(request('/api/study/tasks', method))).status, 403);
  }
  for (const path of ['/admin', '/api/admin/metrics']) {
    assert.equal((await middleware(request(path))).status, 404);
  }
  for (const path of ['/api/auth/logout', '/api/auth/demo']) {
    assert.equal((await middleware(request(path, 'POST'))).headers.get('x-middleware-next'), '1');
  }
  assert.equal((await middleware(request('/api/auth/demo', 'POST', token, 'https://other.example'))).status, 403);

  const realToken = await signSessionToken({
    userId: 'test-user', email: 'user@example.test', displayName: 'Test User', role: 'USER',
  });
  assert.equal((await middleware(request('/api/study/tasks', 'POST', realToken))).headers.get('x-middleware-next'), '1');
});

test('fixtures use the demo identity, study dates and matching task references', () => {
  const now = new Date('2026-12-10T01:00:00Z');
  const user = getDemoUser(now);
  const months = getDemoMonths();
  const tasks = getDemoTasks(now);
  const records = getDemoRecords(now);
  const plan = getDemoPlanItems(now);
  const summary = getDemoCurriculumSummary();

  assert.equal(user.isDemo, true);
  assert.equal(user.role, 'USER');
  assert.equal(user.showInRanking, false);
  assert.equal(records[0].date, '2026-12-09');
  assert.equal(new Set(records.map((record) => record.date)).size, 14);
  assert.equal(months.length, 6);
  assert.equal(tasks.length, 10);
  assert.deepEqual(plan.map((item) => item.date), ['2026-12-09', '2026-12-09', '2026-12-10', '2026-12-10']);
  assert.deepEqual(plan.map((item) => item.status), ['concluido', 'em_andamento', 'pendente', 'pendente']);
  assert.ok(records.every((record) => tasks.some((task) => task.id === record.taskId)));
  assert.ok(plan.every((item) => item.userId === user.id && tasks.some((task) => task.id === item.taskId)));
  assert.equal(summary.existingMonthsCount, months.length);
  assert.equal(summary.existingTasksCount, tasks.length);
  assert.equal(getDemoPreference(now).settings.baseDays, user.baseDays);
});

test('demo queue blocks mutations and leaves local storage untouched', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('Unexpected network request');
  });
  const writes: string[] = [];
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { setItem: (key: string) => writes.push(key) },
  });
  t.after(() => {
    if (originalStorage) Object.defineProperty(globalThis, 'localStorage', originalStorage);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  });

  syncQueue.setDemoMode(true);
  const result = await syncQueue.execute('/api/study/records', 'POST', { hours: 1 });
  assert.equal(result.ok, false);
  assert.match(result.error ?? '', /somente leitura/i);
  assert.equal(syncQueue.getPendingCount(), 0);
  assert.equal(await syncQueue.flush(), true);
  assert.equal(fetchMock.mock.callCount(), 0);
  assert.deepEqual(writes, []);
});
