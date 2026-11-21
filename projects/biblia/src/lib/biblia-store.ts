/* ============================================================
   BIBLIA STORE — as linhas de leitura, com cache e renovação
   O mesmo combinado do projeto original:

   1. lê o cache e pinta na hora
   2. busca na planilha em segundo plano e atualiza
   3. renova sozinho a cada 90 s com a aba visível, ao voltar para a
      aba se o cache passou de 30 s, e ao voltar a ter rede.

   Toda resposta do script (leitura ou escrita) regrava o cache.
   ============================================================ */

import { Injectable, computed, inject, signal } from '@angular/core';
import { LocalCache, SheetsStore, type Linha } from 'core';
import { BibliaApi } from './biblia-api';
import {
  ReadingDraft,
  ReadingRow,
  dataDeHoje,
  draftDe,
  mapReadingRow,
  readingPayload,
} from './model';

export interface BibliaLoad {
  live: boolean;
  error?: string;
}

@Injectable({ providedIn: 'root' })
export class BibliaStore {
  private readonly api = inject(BibliaApi);
  private readonly config = inject(SheetsStore);
  private readonly cache = new LocalCache<ReadingRow[]>({ key: 'biblia_cache_v2' });

  readonly rows = signal<ReadingRow[]>([]);
  readonly loading = signal(false);
  readonly loaded = signal(false);
  readonly error = signal('');

  readonly canWrite = this.api.canWrite;

  /** Nada apontado em /config: as telas oferecem o caminho da configuração. */
  readonly semConfig = computed(() => !this.config.configurado());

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
      this.set(await this.api.list());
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
  private set(linhas: Linha[]): void {
    const rows = linhas.map(mapReadingRow);
    this.rows.set(rows);
    this.cache.write(rows);
    this.error.set('');
  }

  private async gravar(acao: string, corpo: Record<string, unknown>): Promise<void> {
    this.set(await this.api.escrever(acao, corpo));
  }

  /**
   * Tela "Hoje": marca/desmarca a linha como lida.
   *
   * `lidos` e `data_leitura` andam juntos, e é por isso que a ação é um
   * update nosso e não o `marcar` do script — que grava uma data só e
   * apagaria o histórico inteiro do livro a cada leitura.
   */
  async marcar(row: number, lido = true): Promise<void> {
    const atual = this.rows().find((r) => r.row === row);
    // sem a linha na tela não dá para reconstruir o histórico, e um update
    // às capas escreveria a linha em branco por cima do que já existe
    if (!atual) throw new Error('Esta linha ainda não carregou — recarregue e tente de novo.');
    const d = draftDe(atual);
    if (lido) d.leituras.push(dataDeHoje());
    else d.leituras.pop();
    d.lido = lido ? 'Sim' : 'Pendente';
    await this.gravar('update', { row, data: readingPayload(d) });
  }

  /** Tela "Tabela": grava as seis colunas de uma linha. */
  salvar(row: number, d: ReadingDraft): Promise<void> {
    return this.gravar('update', { row, data: readingPayload(d) });
  }

  excluir(row: number): Promise<void> {
    return this.gravar('delete', { row });
  }

  adicionar(d: ReadingDraft): Promise<void> {
    return this.gravar('add', { data: readingPayload(d) });
  }
}
