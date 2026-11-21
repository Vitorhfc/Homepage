/* ============================================================
   BIBLIA API — transporte com o App da Web da planilha de leitura
   Portado de biblia/js/js_api.js.

   Transporte idêntico ao projeto original: GET com o payload em
   ?data= — o Apps Script redireciona o POST e perderia o corpo.
   Por isso leitura e escrita usam o mesmo caminho.
   ============================================================ */

import { Injectable, computed, inject } from '@angular/core';
import { PRECISA_CONFIG, SheetsStore } from 'core';
import { ReadingRow, mapReadingRow } from './model';

@Injectable({ providedIn: 'root' })
export class BibliaApi {
  private readonly sheets = inject(SheetsStore);

  /** Lido a cada chamada: o que for salvo em /config vale na hora. */
  private readonly url = computed(() => this.sheets.biblia());

  /** Chama o App da Web e devolve as linhas já normalizadas. */
  async call(action: string, data: Record<string, unknown> = {}): Promise<ReadingRow[]> {
    const url = this.url();
    if (!url) throw new Error(PRECISA_CONFIG);
    const payload = encodeURIComponent(JSON.stringify({ action, ...data }));
    const r = await fetch(`${url}?data=${payload}`);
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
