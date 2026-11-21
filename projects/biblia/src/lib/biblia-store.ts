/* ============================================================
   BIBLIA STORE — as linhas de leitura, com cache e renovação
   O mesmo combinado do projeto original:

   1. lê o cache e pinta na hora      → 'cache'
   2. busca na planilha em segundo plano e atualiza → 'live'
   3. renova sozinho a cada 90 s com a aba visível, ao voltar para a
      aba se o cache passou de 30 s, e ao voltar a ter rede.

   Toda resposta do script (leitura ou escrita) regrava o cache.
   ============================================================ */

import { Injectable, computed, inject, signal } from '@angular/core';
import { LocalCache } from 'core';
import { BibliaApi } from './biblia-api';
import { ReadingRow } from './model';

export interface BibliaLoad {
  live: boolean;
  error?: string;
}

@Injectable({ providedIn: 'root' })
export class BibliaStore {
  private readonly api = inject(BibliaApi);
  private readonly cache = new LocalCache<ReadingRow[]>({ key: 'biblia_cache_v1' });

  readonly rows = signal<ReadingRow[]>([]);
  readonly loading = signal(false);
  readonly loaded = signal(false);
  readonly error = signal('');

  readonly lidos = computed(() => this.rows().filter((r) => r.lido === 'Sim').length);

  /** Idade do cache — usada pelo agendador de renovação. */
  readonly age = () => this.cache.age();

  /** Cache primeiro, planilha depois. Nunca lança se houver cache. */
  async load(): Promise<BibliaLoad> {
    if (this.loading()) return { live: false };
    this.loading.set(true);
    try {
      const c = this.cache.read();
      if (c) this.rows.set(c.items);
      const rows = await this.api.call('list');
      this.set(rows);
      return { live: true };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (!this.rows().length) this.error.set(msg);
      return { live: false, error: msg };
    } finally {
      this.loading.set(false);
      this.loaded.set(true);
    }
  }

  /** Toda resposta do script reescreve o cache — inclusive as de escrita. */
  private set(rows: ReadingRow[]): void {
    this.rows.set(rows);
    this.cache.write(rows);
    this.error.set('');
  }

  private async run(action: string, data: Record<string, unknown>): Promise<void> {
    this.set(await this.api.call(action, data));
  }

  /** Tela "Hoje": marca a linha como lida. */
  marcar(row: number, lido = true): Promise<void> {
    return this.run('marcar', { row, lido });
  }

  /** Tela "Tabela": grava as cinco colunas de uma linha. */
  salvar(row: number, values: string[]): Promise<void> {
    return this.run('salvar', { row, values });
  }

  excluir(row: number): Promise<void> {
    return this.run('excluir', { row });
  }

  adicionar(values: string[]): Promise<void> {
    return this.run('adicionar', { values });
  }
}
