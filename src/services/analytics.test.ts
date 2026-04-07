import { describe, expect, it } from 'vitest';

import { buildPersonalRecords, buildStreakSummary, buildVolumeHistory, estimateOneRepMax } from '@/services/analytics';

describe('analytics helpers', () => {
  it('estimates one rep max with epley', () => {
    expect(estimateOneRepMax(100, 5)).toBeCloseTo(116.67, 1);
  });

  it('builds personal records per exercise', () => {
    const records = buildPersonalRecords([
      {
        exerciseId: 'bench',
        exerciseName: 'Bench Press',
        completedAt: '2026-04-01T10:00:00.000Z',
        reps: 5,
        weightKg: 100,
      },
      {
        exerciseId: 'bench',
        exerciseName: 'Bench Press',
        completedAt: '2026-04-03T10:00:00.000Z',
        reps: 8,
        weightKg: 92.5,
      },
    ]);

    expect(records[0]).toMatchObject({
      exerciseId: 'bench',
      heaviestWeightKg: 100,
      mostReps: 8,
      repsWeightKg: 92.5,
    });
  });

  it('groups volume entries by training day', () => {
    const history = buildVolumeHistory([
      { completedAt: '2026-04-01T09:00:00.000Z', volumeKg: 500 },
      { completedAt: '2026-04-01T10:00:00.000Z', volumeKg: 250 },
      { completedAt: '2026-04-02T09:00:00.000Z', volumeKg: 300 },
    ]);

    expect(history).toEqual([
      { date: '2026-04-01', totalVolumeKg: 750, sessionCount: 2 },
      { date: '2026-04-02', totalVolumeKg: 300, sessionCount: 1 },
    ]);
  });

  it('builds streak summary from session dates', () => {
    const today = new Date();
    const oneDay = 24 * 60 * 60 * 1000;
    const sessions = [
      { startedAt: new Date(today.getTime()).toISOString() },
      { startedAt: new Date(today.getTime() - oneDay).toISOString() },
      { startedAt: new Date(today.getTime() - oneDay * 2).toISOString() },
    ];

    const streak = buildStreakSummary(sessions);

    expect(streak.currentStreakDays).toBe(3);
    expect(streak.totalSessions).toBe(3);
  });
});
