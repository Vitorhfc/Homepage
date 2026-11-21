/* ============================================================
   BIBLIA API — a aba HISTORICOLEITURA vista de dentro da lib.

   O transporte é contrato compartilhado e mora em core (SheetsClient):
   URL, token, `aba`, o `_row` da resposta e o POST sem preflight. Antes
   a biblília tinha um App da Web próprio e chamava com ?data={"action":…}
   sem token; agora é a mesma planilha dos links, só em outra aba.
   ============================================================ */

import { Injectable, inject } from '@angular/core';
import { ABA_LEITURA, SheetsClient, type Linha } from 'core';

@Injectable({ providedIn: 'root' })
export class BibliaApi {
  private readonly sheets = inject(SheetsClient);

  /** false quando não há URL de escrita: a tela de tabela fica bloqueada. */
  readonly canWrite = this.sheets.podeEscrever;

  list(): Promise<Linha[]> {
    return this.sheets.list(ABA_LEITURA);
  }

  /** add · update · delete. `corpo` traz `{ data }` e, nas edições, `{ row }`. */
  escrever(acao: string, corpo: Record<string, unknown> = {}): Promise<Linha[]> {
    return this.sheets.escrever(ABA_LEITURA, acao, corpo);
  }
}
