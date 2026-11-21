/* ============================================================
   LINKS STORE — os links da planilha, com cache e renovação
   Junta o que js_global.js fazia com variáveis soltas (items,
   readCache, writeCache, cacheAge, setSyncMsg, loadItems): o estado
   passa a ser signal e a tela só lê.

   Fluxo, igual ao original: pinta o cache na hora e busca a planilha
   em segundo plano. Se a planilha não responder e já houver algo na
   tela, mostra o aviso de offline em vez de estourar erro.
   ============================================================ */

import { Injectable, computed, inject, signal } from '@angular/core';
import { LocalCache, MSG_OFFLINE, SheetsStore } from 'core';
import { LinkDraft, LinkItem, buildGroups } from './model';
import { LinksApi } from './links-api';

export interface LoadOutcome {
  live: boolean;
  error?: string;
}

@Injectable({ providedIn: 'root' })
export class LinksStore {
  private readonly api = inject(LinksApi);
  private readonly sheets = inject(SheetsStore);
  private readonly cache = new LocalCache<LinkItem[]>({
    key: 'links_cache_v2',
    legacyArray: true,
  });

  readonly items = signal<LinkItem[]>([]);
  readonly groups = computed(() => buildGroups(this.items()));
  readonly loading = signal(false);
  /** true depois da primeira tentativa terminar (esconde o "Carregando…"). */
  readonly loaded = signal(false);
  /** Falha sem nada para mostrar. */
  readonly error = signal('');
  /** Aviso discreto: planilha não respondeu, estamos com o cache na tela. */
  readonly syncMsg = signal('');

  readonly canWrite = this.api.canWrite;

  /** Nada apontado em /config: a tela oferece o caminho da configuração. */
  readonly semConfig = computed(() => !this.sheets.configurado());

  /** Idade do cache — usada pelo agendador de renovação. */
  readonly age = () => this.cache.age();

  readonly empty = computed(() => this.loaded() && !this.error() && !this.items().length);

  /**
   * Cache primeiro, planilha depois. `force` ignora o cache na tela de
   * espera (é o que o botão ⟳ faz).
   */
  async load(force = false): Promise<LoadOutcome> {
    if (this.loading()) return { live: false };
    this.loading.set(true);
    try {
      if (!force) {
        const c = this.cache.read();
        if (c) this.items.set(c.items);
      }
      const list = await this.api.get();
      this.items.set(list);
      this.cache.write(list);
      this.error.set('');
      this.syncMsg.set('');
      return { live: true };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (this.items().length) this.syncMsg.set(MSG_OFFLINE);
      else this.error.set(msg);
      return { live: false, error: msg };
    } finally {
      this.loading.set(false);
      this.loaded.set(true);
    }
  }

  async add(data: LinkDraft): Promise<void> {
    await this.api.add(data);
    await this.load(true);
  }

  async update(row: number, data: LinkDraft): Promise<void> {
    await this.api.update(row, data);
    await this.load(true);
  }

  async remove(row: number): Promise<void> {
    await this.api.remove(row);
    await this.load(true);
  }

  /**
   * Grava a cor em todo o grupo e mantém o cache em sincronia, para a
   * próxima tela abrir já com ela — igual ao forEach que recalculava
   * `items[].cor` no script antigo.
   */
  async setGroupColor(categoria: string, cor: string): Promise<void> {
    await this.api.setGroupColor(categoria, cor);
    const atualizados = this.items().map((i) => (i.categoria === categoria ? { ...i, cor } : i));
    this.items.set(atualizados);
    this.cache.write(atualizados);
    await this.load(true);
  }
}
