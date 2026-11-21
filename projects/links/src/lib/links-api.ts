/* ============================================================
   LINKS API — a aba LINKS vista de dentro da lib.

   O transporte é contrato compartilhado e mora em core (SheetsClient):
   URL, token, `aba`, o `_row` da resposta e o POST sem preflight. Aqui
   só fica o que é específico dos links — o nome da aba e as ações que a
   planilha deles aceita — para o store não precisar conhecer o resto da
   planilha.
   ============================================================ */

import { Injectable, inject } from '@angular/core';
import { ABA_LINKS, SheetsClient, type Linha } from 'core';

@Injectable({ providedIn: 'root' })
export class LinksApi {
  private readonly sheets = inject(SheetsClient);

  /** false quando não há URL de escrita: as telas de edição ficam bloqueadas. */
  readonly canWrite = this.sheets.podeEscrever;

  list(): Promise<Linha[]> {
    return this.sheets.list(ABA_LINKS);
  }

  /**
   * add · update · delete · groupcolor. `corpo` traz o que a ação ler no
   * script: `{ data }`, `{ row }` ou `{ categoria, cor }`.
   */
  escrever(acao: string, corpo: Record<string, unknown> = {}): Promise<Linha[]> {
    return this.sheets.escrever(ABA_LINKS, acao, corpo);
  }
}
