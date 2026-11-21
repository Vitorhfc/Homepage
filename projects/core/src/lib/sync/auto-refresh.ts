/* ============================================================
   SYNC — renovação automática, sem clique
   Portado de autoRefreshLinks (js_global.js) e autoRefresh (js_api.js).

   dispara em três momentos: o intervalo com a aba visível, ao voltar
   para a aba quando o cache passou da idade máxima, e ao voltar a ter
   rede. Os listeners e o timer morrem junto com o componente.
   ============================================================ */

import { DestroyRef, inject } from '@angular/core';

/** Renovação periódica com a aba visível. */
export const REFRESH_MS = 90_000;
/** Ao voltar para a aba, isso já é considerado velho. */
export const STALE_MS = 30_000;

export const MSG_OFFLINE = 'Sem conexão com a planilha — mostrando o último registro salvo.';

export interface AutoRefreshOptions {
  /** Busca de novo. */
  refresh: () => void | Promise<unknown>;
  /** Idade do cache, para decidir se vale a pena renovar fora do intervalo. */
  age: () => number;
  /**
   * Segura a renovação enquanto houver trabalho não gravado na tela
   * (formulário aberto, linha suja, salvamento em andamento).
   */
  mayRefresh?: () => boolean;
  refreshMs?: number;
  staleMs?: number;
}

/** Precisa ser chamada num contexto de injeção (constructor de componente/service). */
export function startAutoRefresh(options: AutoRefreshOptions): void {
  const refreshMs = options.refreshMs ?? REFRESH_MS;
  const staleMs = options.staleMs ?? STALE_MS;
  let timer: ReturnType<typeof setInterval> | null = null;

  const run = () => {
    if (!options.mayRefresh || options.mayRefresh()) void options.refresh();
  };
  const stop = () => {
    if (timer !== null) clearInterval(timer);
    timer = null;
  };
  const start = () => {
    stop();
    timer = setInterval(() => {
      if (document.visibilityState === 'visible') run();
    }, refreshMs);
  };
  const onVisibility = () => {
    if (document.visibilityState === 'visible') {
      if (options.age() > staleMs) run();
      start();
    } else {
      stop();
    }
  };
  const onOnline = () => {
    if (options.age() > staleMs) run();
  };

  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('online', onOnline);
  start();

  inject(DestroyRef).onDestroy(() => {
    stop();
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('online', onOnline);
  });
}
