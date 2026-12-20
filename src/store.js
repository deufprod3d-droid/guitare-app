import { useCallback, useEffect, useReducer } from 'react';

// État persistant (localStorage) partagé entre tous les composants qui
// utilisent la même clé : le chrono de l'en-tête et le journal restent synchronisés.
const entries = new Map();

function entry(key, initial) {
  if (!entries.has(key)) {
    let value = initial;
    try {
      const s = localStorage.getItem(key);
      if (s != null) value = JSON.parse(s);
    } catch { /* indisponible */ }
    entries.set(key, { value, subs: new Set() });
  }
  return entries.get(key);
}

export function useStored(name, initial) {
  const key = 'guitare:' + name;
  const e = entry(key, initial);
  const [, force] = useReducer((x) => x + 1, 0);
  useEffect(() => {
    e.subs.add(force);
    return () => e.subs.delete(force);
  }, [e]);
  const set = useCallback((upd) => {
    e.value = typeof upd === 'function' ? upd(e.value) : upd;
    try { localStorage.setItem(key, JSON.stringify(e.value)); } catch { /* indisponible */ }
    e.subs.forEach((f) => f());
  }, [e, key]);
  return [e.value, set];
}

// ---- Dates locales ----
export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parseDay = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

// ---- Chrono de séance ----
export const TIMER0 = { start: null, acc: 0, stopped: false };
export const elapsed = (t, now = Date.now()) => t.acc + (t.start ? now - t.start : 0);
export const fmtClock = (ms) => {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(h ? 2 : 1, '0');
  return (h ? h + ':' : '') + mm + ':' + String(s % 60).padStart(2, '0');
};
