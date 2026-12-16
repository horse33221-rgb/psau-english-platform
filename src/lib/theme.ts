import type { Appearance } from './types';

export function darkenHex(hex: string, amount = 32): string {
  const clean = (hex || '#0f4c4c').replace('#', '');
  if (clean.length !== 6) return '#093333';
  const r = Math.max(0, parseInt(clean.slice(0, 2), 16) - amount);
  const g = Math.max(0, parseInt(clean.slice(2, 4), 16) - amount);
  const b = Math.max(0, parseInt(clean.slice(4, 6), 16) - amount);
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}

export function applyAppearance(app: Appearance) {
  const root = document.documentElement;
  root.style.setProperty('--primary', app.primary);
  root.style.setProperty('--primary-dark', darkenHex(app.primary, 32));
  root.style.setProperty('--accent', app.accent);
  root.style.setProperty('--bg', app.bg);
  root.style.setProperty('--card', app.card);
  root.style.setProperty('--font', app.font);
  root.style.setProperty('--font-size', app.fontSize);
}

const AR_MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];

export function formatDateAr(iso: string): string {
  try {
    const d = new Date(iso);
    return `${d.getDate()} ${AR_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  } catch {
    return '';
  }
}
