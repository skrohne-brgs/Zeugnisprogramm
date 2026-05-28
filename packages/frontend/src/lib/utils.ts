import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function gradeColor(note: number | null | undefined): string {
  if (note === null || note === undefined) return '';
  if (note <= 2) return 'bg-green-100 text-green-800 border-green-200';
  if (note <= 4) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
  if (note === 5) return 'bg-orange-100 text-orange-800 border-orange-200';
  return 'bg-red-100 text-red-800 border-red-200';
}

export function formatDate(dateStr: string | Date | null | undefined): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleDateString('de-DE');
}
