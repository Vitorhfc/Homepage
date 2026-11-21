/* ============================================================
   STATE — sinal que se lembra no localStorage
   Troca o salvaPref()/localStorage.getItem espalhado pelos scripts:
   a preferência é um signal normal e o valor volta sozinho na
   próxima visita.
   ============================================================ */

import { WritableSignal, effect, signal } from '@angular/core';

function decode<T>(raw: string, initial: T): T | undefined {
  if (typeof initial === 'number') {
    const n = Number(raw);
    return Number.isFinite(n) ? (n as T) : undefined;
  }
  if (typeof initial === 'boolean') return (raw === '1' || raw === 'true') as T;
  return raw as T;
}

/**
 * Signal persistido em localStorage. Precisa ser criado num contexto de
 * injeção (constructor/campo de componente) para o efeito de gravação.
 */
export function prefSignal<T>(key: string, initial: T): WritableSignal<T> {
  let value = initial;
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      const parsed = decode(raw, initial);
      if (parsed !== undefined) value = parsed;
    }
  } catch {
    /* storage bloqueado: segue com o padrão */
  }

  const s = signal(value) as WritableSignal<T>;
  effect(() => {
    try {
      localStorage.setItem(key, String(s()));
    } catch {
      /* ignora */
    }
  });
  return s;
}
