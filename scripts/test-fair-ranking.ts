import assert from "node:assert";
import {
  calculateFairDailyScores,
  calculateUserRankingMetrics,
  isPomodoroRecord,
  RawRecordForRanking,
} from "../src/lib/fairRanking";

console.log("=== BATERIA DE TESTES DO RANKING JUSTO & REGRAS ANTI-FRAUDE ===");

// 1. Identificação de Pomodoro
assert.strictEqual(isPomodoroRecord({ date: "2026-11-08", hours: 0.5, source: "pomodoro" }), true);
assert.strictEqual(isPomodoroRecord({ date: "2026-11-08", hours: 0.5, source: "manual" }), false);
assert.strictEqual(isPomodoroRecord({ date: "2026-11-08", hours: 0.5, notes: "Bloco tradicional de 30 min concluído." }), true);
assert.strictEqual(isPomodoroRecord({ date: "2026-11-08", hours: 0.5, topics: ["Foco Pomodoro"] }), true);

// 2. Horas manuais limitadas a 2h por dia no ranking
const manualOnlyRecords: RawRecordForRanking[] = [
  { date: "2026-11-08", hours: 6.0, source: "manual" },
];
const scoresManual = calculateFairDailyScores(manualOnlyRecords);
const dayScoreManual = scoresManual.get("2026-11-08")!;
assert.strictEqual(dayScoreManual.manualHours, 6.0, "Total manual bruto deve ser 6h");
assert.strictEqual(dayScoreManual.effectiveManualHours, 2.0, "Total manual efetivo no ranking deve ser limitado a 2.0h");
assert.strictEqual(dayScoreManual.dailyTotal, 2.0, "Pontuação do dia deve ser 2.0h");

// 3. Pomodoro integral + manual limitado
const mixedRecords: RawRecordForRanking[] = [
  { date: "2026-11-08", hours: 4.0, source: "pomodoro" },
  { date: "2026-11-08", hours: 5.0, source: "manual" },
];
const scoresMixed = calculateFairDailyScores(mixedRecords);
const dayScoreMixed = scoresMixed.get("2026-11-08")!;
assert.strictEqual(dayScoreMixed.pomodoroHours, 4.0);
assert.strictEqual(dayScoreMixed.effectiveManualHours, 2.0); // 5.0 limitado a 2.0
assert.strictEqual(dayScoreMixed.dailyTotal, 6.0); // 4.0 + 2.0 = 6.0

// 4. Limite global de 12h/dia
const overloadRecords: RawRecordForRanking[] = [
  { date: "2026-11-08", hours: 14.0, source: "pomodoro" },
  { date: "2026-11-08", hours: 2.0, source: "manual" },
];
const scoresOverload = calculateFairDailyScores(overloadRecords);
const dayScoreOverload = scoresOverload.get("2026-11-08")!;
assert.strictEqual(dayScoreOverload.dailyTotal, 12.0, "Não pode ultrapassar 12.0h por dia no ranking");

// 5. Cálculo semanal e streak
const weekRecords: RawRecordForRanking[] = [
  { date: "2026-11-08", hours: 2.0, source: "pomodoro" },
  { date: "2026-11-07", hours: 3.0, source: "pomodoro" },
  { date: "2026-11-06", hours: 1.5, source: "pomodoro" },
];
const metrics = calculateUserRankingMetrics(weekRecords, new Date("2026-11-08T12:00:00Z"));
assert.strictEqual(metrics.daysThisWeek, 3, "Deveria ter 3 dias estudados nesta semana");
assert.strictEqual(metrics.hoursThisWeek, 6.5, "Deveria ter 6.5h somadas na semana");
assert.strictEqual(metrics.streakDays, 3, "Streak consecutivo de 3 dias");

console.log("✅ TODOS OS TESTES UNITÁRIOS DO RANKING JUSTO PASSARAM!");

