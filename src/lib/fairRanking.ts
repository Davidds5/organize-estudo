export interface RawRecordForRanking {
  date: string;
  hours: number;
  source?: string | null;
  notes?: string | null;
  topics?: string[] | null;
}

export interface FairDayScore {
  date: string;
  pomodoroHours: number;
  manualHours: number;
  effectiveManualHours: number;
  dailyTotal: number;
}

/**
 * Regras Oficiais do Ranking Justo (Comunidade Clovin DEV):
 * 1. Horas via Pomodoro são 100% elegíveis para a pontuação do ranking.
 * 2. Horas manuais ("Lançar Horas") são limitadas a no máximo 2.0h por dia no ranking (evita fraudes sem prejudicar o gráfico pessoal).
 * 3. Teto global máximo de 12.0h por dia por aluno.
 */
export const FAIR_RANKING_RULES = {
  MANUAL_DAILY_CAP_HOURS: 2.0,
  GLOBAL_DAILY_CAP_HOURS: 12.0,
  WEEK_DAYS_LOOKBACK: 7,
};

export function isPomodoroRecord(rec: RawRecordForRanking): boolean {
  // Apenas registros explicitamente marcados com source: "pomodoro" são considerados Pomodoro
  // Evita falsos positivos onde um aluno digita "Pomodoro" nas anotações de um registro manual
  return rec.source === "pomodoro";
}

export function calculateFairDailyScores(records: RawRecordForRanking[]): Map<string, FairDayScore> {
  const scoresByDate = new Map<string, FairDayScore>();

  for (const rec of records) {
    if (!rec.date) continue;
    const existing = scoresByDate.get(rec.date) || {
      date: rec.date,
      pomodoroHours: 0,
      manualHours: 0,
      effectiveManualHours: 0,
      dailyTotal: 0,
    };

    if (isPomodoroRecord(rec)) {
      existing.pomodoroHours += rec.hours || 0;
    } else {
      existing.manualHours += rec.hours || 0;
    }

    scoresByDate.set(rec.date, existing);
  }

  // Aplica os limites por dia
  for (const [, score] of scoresByDate.entries()) {
    score.effectiveManualHours = Math.min(FAIR_RANKING_RULES.MANUAL_DAILY_CAP_HOURS, score.manualHours);
    score.dailyTotal = Math.min(
      FAIR_RANKING_RULES.GLOBAL_DAILY_CAP_HOURS,
      Number((score.pomodoroHours + score.effectiveManualHours).toFixed(1))
    );
  }

  return scoresByDate;
}

export interface UserRankingSummary {
  hoursThisWeek: number;
  daysThisWeek: number;
  hoursTotal: number;
  streakDays: number;
}

export function calculateUserRankingMetrics(
  records: RawRecordForRanking[],
  now: Date = new Date(),
  timezone: string = "America/Sao_Paulo"
): UserRankingSummary {
  const scoresByDate = calculateFairDailyScores(records);

  // Formata datas considerando o fuso horário (padrão Brasil America/Sao_Paulo)
  // Evita o bug comum de servidores Vercel (em UTC) virarem o dia às 21:00 do Horário de Brasília
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const todayStr = formatter.format(now);
  const sevenDaysAgoDate = new Date(now.getTime() - FAIR_RANKING_RULES.WEEK_DAYS_LOOKBACK * 24 * 60 * 60 * 1000);
  const sevenDaysAgoStr = formatter.format(sevenDaysAgoDate);

  let hoursThisWeek = 0;
  let daysThisWeek = 0;
  let hoursTotal = 0;

  for (const [dateStr, score] of scoresByDate.entries()) {
    // Trava anti-fraude: NUNCA contabiliza datas futuras no ranking
    if (dateStr > todayStr) {
      continue;
    }

    hoursTotal += score.dailyTotal;

    if (dateStr >= sevenDaysAgoStr && dateStr <= todayStr) {
      hoursThisWeek += score.dailyTotal;
      if (score.dailyTotal > 0) {
        daysThisWeek++;
      }
    }
  }

  // Cálculo de streak consecutivo
  let streakDays = 0;
  const checkDate = new Date(now);

  // Se não estudou hoje, checa a partir de ontem
  const todayScore = scoresByDate.get(todayStr);
  if (!todayScore || todayScore.dailyTotal <= 0) {
    checkDate.setDate(checkDate.getDate() - 1);
  }

  for (let i = 0; i < 365; i++) {
    const dStr = checkDate.toISOString().slice(0, 10);
    const dayScore = scoresByDate.get(dStr);
    if (dayScore && dayScore.dailyTotal > 0) {
      streakDays++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  return {
    hoursThisWeek: Number(hoursThisWeek.toFixed(1)),
    daysThisWeek,
    hoursTotal: Number(hoursTotal.toFixed(1)),
    streakDays,
  };
}

