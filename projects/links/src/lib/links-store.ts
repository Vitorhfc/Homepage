/* ============================================================
   LINKS STORE — os links da planilha, com cache e renovação
   Junta o que js_global.js fazia com variáveis soltas (items,
   readCache, writeCache, cacheAge, setSyncMsg, loadItems): o estado
   passa a ser signal e a tela só lê.

   Fluxo, igual ao original: pinta o cache na hora e busca a planilha
   em segundo plano. Se a planilha não responder e já houver algo na
   tela, mostra o aviso de offline em vez de estourar erro.

   Toda resposta do script — leitura ou escrita — regrava o cache, então
   depois de um salvar a tela não precisa pedir a planilha de novo.
   ============================================================ */

import { Injectable, computed, inject, signal } from '@angular/core';
import { LocalCache, MSG_OFFLINE, SheetsStore, type Linha } from 'core';
import { LinkDraft, LinkItem, buildGroups, linkPayload, mapLinkRow } from './model';
import { LinksApi } from './links-api';

export interface LoadOutcome {
  live: boolean;
  error?: string;
}

@Injectable({ providedIn: 'root' })
export class LinksStore {
  private readonly api = inject(LinksApi);
  private readonly config = inject(SheetsStore);
  private readonly cache = new LocalCache<LinkItem[]>({
    key: 'links_cache_v3',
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
  readonly semConfig = computed(() => !this.config.configurado());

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
      this.set(await this.api.list());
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

  private set(linhas: Linha[]): void {
    const list = linhas.map(mapLinkRow);
    this.items.set(list);
    this.cache.write(list);
    this.error.set('');
    this.syncMsg.set('');
  }

  async add(data: LinkDraft): Promise<void> {
    this.set(await this.api.escrever('add', { data: linkPayload(data) }));
  }

  async update(row: number, data: LinkDraft): Promise<void> {
    this.set(await this.api.escrever('update', { row, data: linkPayload(data) }));
  }

  async remove(row: number): Promise<void> {
    this.set(await this.api.escrever('delete', { row }));
  }

  /** Grava a cor em todas as linhas do grupo. */
  async setGroupColor(categoria: string, cor: string): Promise<void> {
    this.set(await this.api.escrever('groupcolor', { categoria, cor }));
  }
}
