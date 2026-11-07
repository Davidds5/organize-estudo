import assert from "assert";

function expect<T>(actual: T) {
  return {
    toBe(expected: T) {
      assert.strictEqual(actual, expected);
    },
    toBeGreaterThan(expected: number) {
      assert.ok((actual as any) > expected);
    },
    toBeLessThan(expected: number) {
      assert.ok((actual as any) < expected);
    },
    toBeNull() {
      assert.strictEqual(actual, null);
    },
  };
}

export {};

// Simulação pura do modelo de timer solicitado pelo usuário
export interface TimerState {
  status: "idle" | "running" | "paused";
  mode: "focus" | "shortBreak" | "longBreak";
  durationMs: number;
  remainingMs: number;
  endAt: number | null;
  selectedTaskId?: string;
  updatedAt: number;
}

export function createTimer(durationMinutes: number = 30): TimerState {
  const durationMs = durationMinutes * 60 * 1000;
  return {
    status: "idle",
    mode: "focus",
    durationMs,
    remainingMs: durationMs,
    endAt: null,
    updatedAt: Date.now(),
  };
}

export function startTimer(state: TimerState, now: number = Date.now()): TimerState {
  const remaining = state.status === "paused" ? state.remainingMs : state.durationMs;
  return {
    ...state,
    status: "running",
    remainingMs: remaining,
    endAt: now + remaining,
    updatedAt: now,
  };
}

export function pauseTimer(state: TimerState, now: number = Date.now()): TimerState {
  if (state.status !== "running" || !state.endAt) return state;
  const remaining = Math.max(0, state.endAt - now);
  return {
    ...state,
    status: "paused",
    remainingMs: remaining,
    endAt: null,
    updatedAt: now,
  };
}

export function resumeTimer(state: TimerState, now: number = Date.now()): TimerState {
  if (state.status !== "paused") return state;
  return {
    ...state,
    status: "running",
    endAt: now + state.remainingMs,
    updatedAt: now,
  };
}

export function resetTimer(state: TimerState, now: number = Date.now()): TimerState {
  return {
    ...state,
    status: "idle",
    remainingMs: state.durationMs,
    endAt: null,
    updatedAt: now,
  };
}

export function calculateElapsedMinutes(state: TimerState, now: number = Date.now()): number {
  let currentRemaining = state.remainingMs;
  if (state.status === "running" && state.endAt) {
    currentRemaining = Math.max(0, state.endAt - now);
  }
  const elapsedMs = Math.max(0, state.durationMs - currentRemaining);
  return Number((elapsedMs / (60 * 1000)).toFixed(1));
}

// =========================================================================
// TESTES DE VERIFICAÇÃO DO MODELO
// =========================================================================
async function main() {
  console.log("=== BATERIA DE TESTES DO MODELO POMODORO BASEADO EM TIMESTAMP ===");
  let failed = 0;
  let passed = 0;

  function assert(desc: string, condition: boolean, extra = "") {
    if (condition) {
      console.log(`✅ PASS: ${desc} ${extra}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${desc} ${extra}`);
      failed++;
    }
  }

  const baseTime = 1000000;

  // 1. Iniciar timer de 30m
  let timer = createTimer(30);
  timer = startTimer(timer, baseTime);
  assert("Timer iniciado com 30m e status running", timer.status === "running" && timer.endAt === baseTime + 30 * 60 * 1000);

  // 2. Simular 5 minutos decorridos (restam 25m) e PAUSAR
  const timeAfter5m = baseTime + 5 * 60 * 1000;
  timer = pauseTimer(timer, timeAfter5m);
  const remainingMin = Math.round(timer.remainingMs / 60000);
  assert("Pausar congela o tempo restante exatamente em 25 minutos", timer.status === "paused" && remainingMin === 25, `(Restante: ${remainingMin}m)`);

  // 3. Simular que se passaram 10 minutos com o timer PAUSADO (não pode consumir tempo!)
  const timeAfterPause10m = timeAfter5m + 10 * 60 * 1000;
  assert("Timer pausado não perde tempo enquanto parado", timer.remainingMs === 25 * 60 * 1000);

  // 4. RETOMAR após a pausa
  timer = resumeTimer(timer, timeAfterPause10m);
  assert("Retomar calcula novo endAt preservando os 25m", timer.status === "running" && timer.endAt === timeAfterPause10m + 25 * 60 * 1000);

  // 5. Simular 5 pausas e retomadas seguidas
  let multiTime = timeAfterPause10m;
  for (let i = 1; i <= 5; i++) {
    multiTime += 1000; // 1s de execução
    timer = pauseTimer(timer, multiTime);
    multiTime += 60000; // 1 min pausado
    timer = resumeTimer(timer, multiTime);
  }
  const remainingSecAfterMulti = Math.round(timer.remainingMs / 1000);
  assert("5 pausas/retomadas preservam o tempo sem resetar", remainingSecAfterMulti <= 1500 && remainingSecAfterMulti >= 1490, `(${remainingSecAfterMulti}s)`);

  // 6. Concluir antes do fim (Early Finish): contar só tempo decorrido
  // Se rodou 5 minutos do bloco de 30m, decorrido deve ser ~5.1m (não 30m!)
  const elapsed = calculateElapsedMinutes(timer, multiTime);
  assert("Concluir antes do fim calcula apenas o tempo realmente decorrido", elapsed < 6 && elapsed >= 5, `(Decorrido: ${elapsed}m vs 30m)`);

  // 7. Reiniciar volta para durationMs e idle
  timer = resetTimer(timer, multiTime);
  assert("Reiniciar volta para durationMs cheia e status idle", timer.status === "idle" && timer.remainingMs === 30 * 60 * 1000);

  console.log(`\nResultado da Validação: ${passed} PASS, ${failed} FAIL`);
  if (failed > 0) process.exit(1);
}

main().catch(console.error);
