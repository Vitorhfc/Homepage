/* ============================================================
   BIBLIA API — transporte com o App da Web da planilha de leitura
   Portado de biblia/js/js_api.js.

   Transporte idêntico ao projeto original: GET com o payload em
   ?data= — o Apps Script redireciona o POST e perderia o corpo.
   Por isso leitura e escrita usam o mesmo caminho.
   ============================================================ */

import { Injectable, inject } from '@angular/core';
import { BIBLIA_URL, NO_SECRETS } from 'core';
import { ReadingRow, mapReadingRow } from './model';

@Injectable({ providedIn: 'root' })
export class BibliaApi {
  private readonly url = inject(BIBLIA_URL);

  /** Chama o App da Web e devolve as linhas já normalizadas. */
  async call(action: string, data: Record<string, unknown> = {}): Promise<ReadingRow[]> {
    if (!this.url) throw new Error(NO_SECRETS);
    const payload = encodeURIComponent(JSON.stringify({ action, ...data }));
    const r = await fetch(`${this.url}?data=${payload}`);
    let j: { error?: string; rows?: Record<string, unknown>[] };
    try {
      j = (await r.json()) as typeof j;
    } catch {
      throw new Error('resposta inválida do servidor');
    }
    if (j.error) throw new Error(j.error);
    return (j.rows ?? []).map((x) => mapReadingRow(x, Number(x['row'])));
  }
}
