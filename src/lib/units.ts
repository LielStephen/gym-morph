import type { WeightUnit } from '@/types/domain';

const LB_IN_KG = 0.45359237;

export function toKg(value: number, unit: WeightUnit) {
  return unit === 'kg' ? value : value * LB_IN_KG;
}

export function fromKg(value: number, unit: WeightUnit) {
  return unit === 'kg' ? value : value / LB_IN_KG;
}

export function formatWeight(valueKg: number, unit: WeightUnit, digits = 1) {
  return `${fromKg(valueKg, unit).toFixed(digits)} ${unit}`;
}

export function formatDistance(meters?: number | null) {
  if (!meters) {
    return '0 km';
  }

  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }

  return `${(meters / 1000).toFixed(2)} km`;
}

export function parseOptionalNumber(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}
