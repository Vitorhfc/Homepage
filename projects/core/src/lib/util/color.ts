/* ============================================================
   UTIL — cores de grupo
   Portado de javascript/geral/js_global.js (hslToHex → buildGroups,
   menos buildGroups que é regra da planilha e mora na lib links).
   ============================================================ */

import { isColor, safeColor } from './text';

/** Cor de quem está sem grupo. */
export const NEUTRAL = '#8b93a7';

export function hslToHex(h: number, s: number, l: number): string {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) =>
    Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
  return '#' + [f(0), f(8), f(4)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

/** Converte qualquer cor CSS válida para #rrggbb (necessário para <input type=color>). */
export function toHex(c: unknown): string {
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return NEUTRAL;
  ctx.fillStyle = '#000000';
  ctx.fillStyle = safeColor(c, NEUTRAL);
  return /^#[0-9a-f]{6}$/i.test(ctx.fillStyle) ? ctx.fillStyle : NEUTRAL;
}

export function hexToHue(hex: string): number | null {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return null;
  const [r, g, b] = [1, 2, 3].map((i) => parseInt(m[i]!, 16) / 255);
  const mx = Math.max(r!, g!, b!);
  const mn = Math.min(r!, g!, b!);
  const d = mx - mn;
  if (!d) return 0;
  let h =
    mx === r ? ((g! - b!) / d) % 6 : mx === g ? (b! - r!) / d + 2 : (r! - g!) / d + 4;
  h *= 60;
  return h < 0 ? h + 360 : h;
}

/** Cor aleatória agradável sobre fundo escuro: a mais distante das cores em `avoid`. */
export function randomColor(avoid: string[] = []): string {
  const used = avoid.map(hexToHue).filter((h): h is number => h !== null);
  let best = Math.random() * 360;
  let bd = -1;
  for (let k = 0; k < 40; k++) {
    const h = Math.random() * 360;
    const d = used.length
      ? Math.min(...used.map((u) => { const x = Math.abs(u - h); return Math.min(x, 360 - x); }))
      : 999;
    if (d > bd) { bd = d; best = h; }
  }
  return hslToHex(best, 62 + Math.random() * 18, 58 + Math.random() * 8);
}

/** Cor estável (sem aleatoriedade) para grupos que ainda não têm cor na planilha. */
export function fallbackColor(nome: string): string {
  let h = 0;
  for (const ch of String(nome)) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return hslToHex(h, 70, 66);
}

/** Só passa adiante o que é cor válida, já em #rrggbb. */
export function asHex(c: unknown): string | null {
  return isColor(c) ? toHex(c) : null;
}
