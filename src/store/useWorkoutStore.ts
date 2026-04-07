import { create } from 'zustand';

interface WorkoutState {
  activeSessionId: string | null;
  timerEndsAt: number | null;
  timerDurationSec: number;
  hydrateActiveSession: (sessionId: string | null) => void;
  startTimer: (durationSec: number) => void;
  stopTimer: () => void;
}

export const useWorkoutStore = create<WorkoutState>((set) => ({
  activeSessionId: null,
  timerEndsAt: null,
  timerDurationSec: 0,
  hydrateActiveSession: (activeSessionId) => set({ activeSessionId }),
  startTimer: (timerDurationSec) =>
    set({
      timerDurationSec,
      timerEndsAt: Date.now() + timerDurationSec * 1000,
    }),
  stopTimer: () =>
    set({
      timerEndsAt: null,
      timerDurationSec: 0,
    }),
}));
