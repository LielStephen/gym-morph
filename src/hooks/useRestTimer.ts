import { useEffect, useState } from 'react';

import { useWorkoutStore } from '@/store/useWorkoutStore';

export function useRestTimer() {
  const timerEndsAt = useWorkoutStore((state) => state.timerEndsAt);
  const timerDurationSec = useWorkoutStore((state) => state.timerDurationSec);
  const stopTimer = useWorkoutStore((state) => state.stopTimer);
  const [remainingSec, setRemainingSec] = useState(0);

  useEffect(() => {
    if (!timerEndsAt) {
      setRemainingSec(0);
      return;
    }

    const update = () => {
      const next = Math.max(0, Math.ceil((timerEndsAt - Date.now()) / 1000));
      setRemainingSec(next);
      if (next === 0) {
        stopTimer();
      }
    };

    update();
    const interval = setInterval(update, 250);

    return () => clearInterval(interval);
  }, [stopTimer, timerEndsAt]);

  return {
    remainingSec,
    isActive: Boolean(timerEndsAt),
    timerDurationSec,
  };
}
