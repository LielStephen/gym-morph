import { differenceInCalendarDays, format, isSameDay, startOfWeek } from 'date-fns';

import type { PersonalRecord, SessionSummary, StreakSummary, VolumeHistoryPoint } from '@/types/domain';

export interface StrengthSetForAnalytics {
  exerciseId: string;
  exerciseName: string;
  completedAt: string;
  reps: number;
  weightKg: number;
}

export interface VolumeEntry {
  completedAt: string;
  volumeKg: number;
}

export function estimateOneRepMax(weightKg: number, reps: number) {
  if (reps <= 0) {
    return weightKg;
  }

  return weightKg * (1 + reps / 30);
}

export function buildPersonalRecords(strengthSets: StrengthSetForAnalytics[]): PersonalRecord[] {
  const records = new Map<string, PersonalRecord>();

  for (const set of strengthSets) {
    const current = records.get(set.exerciseId);
    const estimatedOneRepMaxKg = estimateOneRepMax(set.weightKg, set.reps);

    if (!current) {
      records.set(set.exerciseId, {
        exerciseId: set.exerciseId,
        exerciseName: set.exerciseName,
        heaviestWeightKg: set.weightKg,
        bestEstimatedOneRepMaxKg: estimatedOneRepMaxKg,
        mostReps: set.reps,
        repsWeightKg: set.weightKg,
        achievedAt: set.completedAt,
      });
      continue;
    }

    const next: PersonalRecord = {
      ...current,
      heaviestWeightKg: Math.max(current.heaviestWeightKg, set.weightKg),
      bestEstimatedOneRepMaxKg: Math.max(current.bestEstimatedOneRepMaxKg, estimatedOneRepMaxKg),
      mostReps: current.mostReps,
      repsWeightKg: current.repsWeightKg,
      achievedAt:
        current.bestEstimatedOneRepMaxKg >= estimatedOneRepMaxKg ? current.achievedAt : set.completedAt,
    };

    if (set.reps > current.mostReps || (set.reps === current.mostReps && set.weightKg > current.repsWeightKg)) {
      next.mostReps = set.reps;
      next.repsWeightKg = set.weightKg;
    }

    records.set(set.exerciseId, next);
  }

  return [...records.values()].sort((left, right) => right.bestEstimatedOneRepMaxKg - left.bestEstimatedOneRepMaxKg);
}

export function buildVolumeHistory(entries: VolumeEntry[]): VolumeHistoryPoint[] {
  const grouped = new Map<string, VolumeHistoryPoint>();

  for (const entry of entries) {
    const key = format(new Date(entry.completedAt), 'yyyy-MM-dd');
    const current = grouped.get(key);

    if (current) {
      current.totalVolumeKg += entry.volumeKg;
      current.sessionCount += 1;
      continue;
    }

    grouped.set(key, {
      date: key,
      totalVolumeKg: entry.volumeKg,
      sessionCount: 1,
    });
  }

  return [...grouped.values()].sort((left, right) => left.date.localeCompare(right.date));
}

export function buildStreakSummary(sessions: Pick<SessionSummary, 'startedAt'>[]): StreakSummary {
  if (sessions.length === 0) {
    return {
      currentStreakDays: 0,
      totalSessions: 0,
      sessionsThisWeek: 0,
    };
  }

  const uniqueDays = sessions
    .map((session) => new Date(session.startedAt))
    .sort((left, right) => right.getTime() - left.getTime())
    .filter((date, index, array) => index === 0 || !isSameDay(date, array[index - 1]));

  let streak = 1;
  for (let index = 1; index < uniqueDays.length; index += 1) {
    const previous = uniqueDays[index - 1];
    const current = uniqueDays[index];

    if (differenceInCalendarDays(previous, current) === 1) {
      streak += 1;
      continue;
    }

    break;
  }

  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const sessionsThisWeek = sessions.filter((session) => new Date(session.startedAt) >= weekStart).length;

  return {
    currentStreakDays: streak,
    totalSessions: sessions.length,
    sessionsThisWeek,
  };
}
