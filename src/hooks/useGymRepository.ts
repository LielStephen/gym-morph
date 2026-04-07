import { useMemo } from 'react';

import { useSQLiteContext } from 'expo-sqlite';

import { createGymRepository } from '@/db/repository';

export function useGymRepository() {
  const db = useSQLiteContext();
  return useMemo(() => createGymRepository(db), [db]);
}
