/* ============================================================
   LINKS DASHBOARD — tela inicial
   Busca, filtros por grupo (recolhíveis), alternador de organização
   no canto superior esquerdo e tamanho dos blocos.
   Portado de javascript/js_index.js.
   ============================================================ */

import { ChangeDetectionStrategy, Component, HostListener, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  BackgroundComponent,
  IconComponent,
  isUrl,
  norm,
  prefSignal,
  safeUrl,
  startAutoRefresh,
} from 'core';
import { LinksStore } from '../links-store';
import { LinkItem, ORDENADORES, SortMode, corDoLink } from '../model';

const TODAS = 'Todas';
const SIZES = [.6, .7, .8, .9, 1, 1.15, 1.3, 1.5];

export interface Chip {
  nome: string;
  cor: string | null;
  ativo: boolean;
}

@Component({
  selector: 'links-dashboard',
  templateUrl: './links-dashboard.html',
  styleUrl: './links-dashboard.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, BackgroundComponent, IconComponent],
})
export class LinksDashboard {
  readonly store = inject(LinksStore);
  readonly sizes = SIZES;

  readonly busca = signal('');
  readonly catEscolhida = signal<string>(TODAS);
  /** Preferências que voltam sozinhas na próxima visita. */
  readonly sortMode = prefSignal<SortMode>('links_sort', 'grupo');
  readonly filtrosVisiveis = prefSignal<boolean>('links_filtros', true);
  readonly sizeIdx = prefSignal<number>('links_size', 3);

  constructor() {
    void this.store.load(false);
    startAutoRefresh({ refresh: () => this.store.load(false), age: this.store.age });
  }

  /* ---------- estado derivado ---------- */

  /** O modo salvo pode ser qualquer coisa; nunca deixa sair do quadro. */
  readonly modo = computed<SortMode>(() => (this.sortMode() === 'az' ? 'az' : 'grupo'));

  /** Categoria realmente em uso: se o grupo sumiu da planilha, volta para Todas. */
  readonly categoria = computed<string>(() => {
    const c = this.catEscolhida();
    if (c === TODAS) return TODAS;
    return this.store.groups().has(c) ? c : TODAS;
  });

  readonly chips = computed<Chip[]>(() => {
    if (this.store.groups().size === 0) return [];
    const atual = this.categoria();
    const base = [...this.store.groups()].map(([nome, g]) => ({
      nome,
      cor: g.cor,
      ativo: nome === atual,
    }));
    return [{ nome: TODAS, cor: null, ativo: atual === TODAS }, ...base];
  });

  readonly temGrupos = computed(() => this.chips().length > 0);

  /** Filtro + organização escolhida. */
  readonly visiveis = computed<LinkItem[]>(() => {
    const q = norm(this.busca());
    const cat = this.categoria();
    const filtrados = this.store
      .items()
      .filter(
        (i) =>
          (cat === TODAS || i.categoria === cat) &&
          (!q || norm(`${i.nome} ${i.categoria} ${i.descricao} ${i.link}`).includes(q)),
      );
    return ORDENADORES[this.modo()](filtrados);
  });

  readonly temBusca = computed(() => this.busca().trim().length > 0);
  readonly textoBusca = computed(() => this.busca().trim());

  /** "Carregando…", "planilha vazia", o erro — ou nada, quando há cards. */
  readonly status = computed(() => {
    if (this.store.error()) return '⚠️ ' + this.store.error();
    if (!this.store.loaded()) return 'Carregando…';
    if (this.store.empty()) return 'Planilha vazia — use ✎ para adicionar links.';
    return '';
  });

  readonly tamanho = computed(() => {
    const i = Math.min(Math.max(Math.trunc(this.sizeIdx()), 0), SIZES.length - 1);
    return SIZES[i]!;
  });

  corDo(item: LinkItem): string {
    return corDoLink(item, this.store.groups());
  }

  /** Atraso do flutuar e do aparecer: mantém o escalonamento original. */
  delayFlutuar(n: number): string {
    return `${-(n % 8) * 0.55}s`;
  }
  delayAparecer(n: number): string {
    return `${Math.min(n, 20) * 0.03}s`;
  }

  /* ---------- ações ---------- */

  alternarSort(): void {
    this.sortMode.set(this.modo() === 'grupo' ? 'az' : 'grupo');
  }

  readonly rotuloSort = computed(() => (this.modo() === 'grupo' ? 'Ordem alfabética' : 'Por grupos'));
  readonly glifoSort = computed(() => (this.modo() === 'grupo' ? 'A–Z' : '≡'));
  readonly tituloSort = computed(() => {
    const atual = this.modo() === 'grupo' ? 'por grupos' : 'em ordem alfabética';
    const outro = this.modo() === 'grupo' ? 'ordem alfabética' : 'por grupos';
    return `Organizado ${atual} — clique para ${outro}`;
  });

  escolherChip(nome: string): void {
    this.catEscolhida.set(nome);
  }

  alternarFiltros(): void {
    this.filtrosVisiveis.set(!this.filtrosVisiveis());
  }

  readonly corResumo = computed(() => {
    const c = this.categoria();
    return c === TODAS ? null : (this.store.groups().get(c)?.cor ?? null);
  });

  escreverBusca(v: string): void {
    this.busca.set(v);
  }

  /** Ícone é imagem quando a planilha traz uma URL; senão é emoji/texto. */
  ehImagem(icone: string): boolean {
    return isUrl(icone);
  }

  /** Enter abre a pesquisa; Esc esvazia a caixa. */
  naTeclaBusca(e: KeyboardEvent): void {
    if (e.key === 'Enter') this.pesquisar();
    if (e.key === 'Escape') this.busca.set('');
  }

  /** Enter/→ : filtra enquanto digita e, na tecla, joga no Google (ou abre o endereço). */
  pesquisar(): void {
    const q = this.busca().trim();
    if (!q) return;
    if (/^https?:\/\/\S+$/i.test(q) || /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(q)) {
      location.href = /^https?:\/\//i.test(q) ? q : 'https://' + q;
      return;
    }
    location.href = 'https://www.google.com/search?q=' + encodeURIComponent(q);
  }

  hrefDo(item: LinkItem): string {
    return safeUrl(item.link);
  }

  abrir(item: LinkItem, event: MouseEvent): void {
    const href = this.hrefDo(item);
    if (href === '#' || (event.target as HTMLElement).closest('a')) return;
    window.open(href, '_blank', 'noopener');
  }

  menor(): void {
    if (this.sizeIdx() > 0) this.sizeIdx.update((i) => i - 1);
  }
  maior(): void {
    if (this.sizeIdx() < SIZES.length - 1) this.sizeIdx.update((i) => i + 1);
  }

  @HostListener('document:keydown', ['$event'])
  tecla(e: KeyboardEvent): void {
    if (e.key === '/' && (document.activeElement?.tagName ?? '') !== 'INPUT') {
      e.preventDefault();
      (document.getElementById('busca') as HTMLInputElement | null)?.focus();
    }
  }
}
