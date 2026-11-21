/* ============================================================
   LINKS API — todos os fluxos com a planilha de links
   Portado de javascript/geral/js_googlesheets.js.

   Ler = GET. Escrever = POST com Content-Type text/plain (evita o
   preflight CORS do Apps Script). O Apps Script só aceita GET e POST
   de verdade: update/delete/groupcolor vão como POST com "action".
   ============================================================ */

import { Injectable, computed, inject } from '@angular/core';
import { PRECISA_CONFIG, SheetsStore } from 'core';
import { NO_URL } from './config';
import { LinkDraft, LinkItem, mapLinkRow } from './model';

@Injectable({ providedIn: 'root' })
export class LinksApi {
  private readonly sheets = inject(SheetsStore);

  /** Lido a cada chamada: configurar outra planilha em /config vale na hora. */
  private readonly cfg = computed(() => this.sheets.links());

  /** false quando não há URL de escrita: as telas de edição ficam bloqueadas. */
  readonly canWrite = computed(() => !!this.cfg().appsScriptUrl);

  /** Lê a planilha pelo Apps Script; sem URL, cai no gviz somente-leitura. */
  async get(): Promise<LinkItem[]> {
    const cfg = this.cfg();
    if (!cfg.appsScriptUrl && !cfg.sheetId) throw new Error(PRECISA_CONFIG);

    if (cfg.appsScriptUrl) {
      const url = `${cfg.appsScriptUrl}?token=${encodeURIComponent(cfg.token)}`;
      const j = (await (await fetch(url)).json()) as { error?: string; rows?: Record<string, unknown>[] };
      if (j.error) throw new Error(j.error);
      return (j.rows ?? []).map((x) => mapLinkRow(x, Number(x['_row'])));
    }

    // modo somente leitura: planilha compartilhada como "qualquer pessoa com o link"
    const url = `https://docs.google.com/spreadsheets/d/${cfg.sheetId}/gviz/tq?tqx=out:json&headers=1`;
    const txt = await (await fetch(url)).text();
    const m = txt.match(/setResponse\(([\s\S]*)\);?\s*$/);
    if (!m) {
      throw new Error(
        'Não consegui ler a planilha. Verifique o ID e o compartilhamento ("qualquer pessoa com o link").',
      );
    }
    const t = (JSON.parse(m[1]!) as { table: GvizTable }).table;
    const cols = t.cols.map((c) => c.label);
    return t.rows
      .map((rw, i) => {
        const o: Record<string, unknown> = {};
        cols.forEach((c, idx) => {
          const cell = rw.c[idx];
          o[c] = cell ? (cell.f ?? cell.v ?? '') : '';
        });
        return mapLinkRow(o, i + 2);
      })
      .filter((x) => x.nome || x.link);
  }

  /** POST com o payload JSON no corpo. Lança com a mensagem do script. */
  private async post(payload: Record<string, unknown>): Promise<unknown> {
    if (!this.canWrite()) throw new Error(NO_URL);
    const cfg = this.cfg();
    const r = await fetch(cfg.appsScriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ token: cfg.token, ...payload }),
    });
    const j = (await r.json()) as { error?: string };
    if (j.error) throw new Error(j.error);
    return j;
  }

  /** Adiciona uma linha. */
  add(data: LinkDraft): Promise<unknown> {
    return this.post({ action: 'add', data });
  }

  /** Substitui a linha `row`. */
  update(row: number, data: LinkDraft): Promise<unknown> {
    return this.post({ action: 'update', row, data });
  }

  /** Remove a linha `row`. */
  remove(row: number): Promise<unknown> {
    return this.post({ action: 'delete', row });
  }

  /** Grava a cor em TODAS as linhas do grupo. */
  setGroupColor(categoria: string, cor: string): Promise<unknown> {
    return this.post({ action: 'groupcolor', categoria, cor });
  }
}

interface GvizTable {
  cols: { label: string }[];
  rows: { c: ({ f?: string; v?: string | number } | null)[] }[];
}
