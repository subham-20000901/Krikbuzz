export const API_BASE_URL = import.meta.env.VITE_API_URL || '';
export const WS_BASE_URL = import.meta.env.VITE_WS_URL || '';

export const TOKEN_KEY = 'krikbuzz_token';

/** Convert legal ball count into cricket overs notation (e.g. 7 -> 1.1). */
export function formatOvers(legalBalls = 0) {
  const balls = Math.max(0, Number(legalBalls) || 0);
  return `${Math.floor(balls / 6)}.${balls % 6}`;
}

export function formatTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function getErrorMessage(error, fallback = 'Something went wrong') {
  return error?.response?.data?.error || error?.message || fallback;
}

export function deliveryLabelTone(label = '') {
  if (label === 'W') return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
  if (label.startsWith('Wd') || label.startsWith('Nb') || label.endsWith('b') || label.endsWith('lb')) {
    return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
  }
  if (label === '4' || label === '6') {
    return 'bg-pitch-500/20 text-pitch-300 border-pitch-500/40';
  }
  if (label === '0') return 'bg-white/5 text-slate-400 border-white/10';
  return 'bg-navy-700/70 text-slate-200 border-white/10';
}
