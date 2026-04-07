import { format, formatDistanceToNowStrict, isThisWeek } from 'date-fns';

import type { SessionSummary, WeightUnit } from '@/types/domain';
import { formatDistance, formatWeight } from '@/lib/units';

export function formatSessionDate(iso: string) {
  return format(new Date(iso), 'EEE, MMM d');
}

export function formatDateTime(iso: string) {
  return format(new Date(iso), 'MMM d, h:mm a');
}

export function formatDuration(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes === 0) {
    return `${seconds}s`;
  }

  return `${minutes}m ${seconds.toString().padStart(2, '0')}s`;
}

export function formatElapsedFromNow(iso: string) {
  return formatDistanceToNowStrict(new Date(iso), { addSuffix: true });
}

export function formatVolume(valueKg: number, unit: WeightUnit) {
  return formatWeight(valueKg, unit, 0);
}

export function describeCardio(distanceMeters?: number | null, durationSec?: number | null) {
  const parts = [];

  if (distanceMeters) {
    parts.push(formatDistance(distanceMeters));
  }

  if (durationSec) {
    parts.push(formatDuration(durationSec));
  }

  return parts.join(' • ') || 'Logged cardio';
}

export function groupHistoryLabel(session: SessionSummary) {
  if (isThisWeek(new Date(session.startedAt))) {
    return 'This Week';
  }

  return format(new Date(session.startedAt), 'MMMM yyyy');
}
