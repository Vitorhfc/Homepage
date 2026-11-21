/* ============================================================
   UTIL — texto, datas e segurança de conteúdo
   Portado de javascript/geral/js_security.js e da parte de texto
   de javascript/geral/js_global.js.
   ============================================================ */

/**
 * Normaliza para comparação/busca: minúsculo, sem espaços nas pontas e sem acentos.
 * `\p{Mn}` = marcas não-espaçadas, ou seja, os acentos que sobram depois do NFD.
 */
export function norm(s: unknown): string {
  return String(s ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '');
}

/** Comparação de strings em pt-BR, com números naturais (2 < 10). */
export function cmp(a: string, b: string): number {
  return String(a).localeCompare(String(b), 'pt-BR', { sensitivity: 'base', numeric: true });
}

/**
 * `aaaa-mm-dd` sozinho é entendido por `new Date()` como meia-noite UTC, e em
 * fuso atrás de Greenwich isso devolve o dia anterior. Data de planilha é só
 * dia, sem hora, então o parse precisa ser local.
 */
function comoDiaLocal(v: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

/** Data da planilha para dd/mm/aaaa; devolve o texto como veio se não for data. */
export function fmtDate(v: string): string {
  if (!v) return '';
  const d = comoDiaLocal(String(v).trim());
  return d ? d.toLocaleDateString('pt-BR') : String(v);
}

/** Data da planilha para o value de <input type="date"> (aaaa-mm-dd). */
export function toInputDate(v: string | Date): string {
  const d = v instanceof Date ? v : comoDiaLocal(String(v).trim());
  if (!d || isNaN(d.getTime())) return '';
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function todayISO(): string {
  return toInputDate(new Date());
}

/** true se for uma URL http(s) — usada para ícones em imagem. */
export function isUrl(s: unknown): boolean {
  return /^https?:\/\//i.test(String(s ?? '').trim());
}

/** Só deixa passar http(s). Bloqueia javascript:, data: etc. nos links dos cards. */
export function safeUrl(u: unknown): string {
  const s = String(u ?? '').trim();
  return /^https?:\/\//i.test(s) ? s : '#';
}

/** true se o navegador reconhece o valor como cor CSS válida. */
export function isColor(c: unknown): boolean {
  if (!c) return false;
  const t = document.createElement('i');
  t.style.color = String(c);
  return !!t.style.color;
}

/** Devolve a cor se for válida; senão o fallback. */
export function safeColor(c: unknown, fallback = '#8aa4ff'): string {
  return isColor(c) ? String(c) : fallback;
}

/** true se o texto parece um endereço (github.com/x) — usado pela busca da tela inicial. */
export function looksLikeDomain(s: string): boolean {
  return /^https?:\/\/\S+$/i.test(s) || /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(s);
}
