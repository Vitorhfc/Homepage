/* ============================================================
   BIBLIA HOJE — próximo texto da fila e barra de progresso
   Abre com o que está no localStorage e se renova sozinha.
   Portado de biblia/js/js_hoje.js.
   ============================================================ */

import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BackgroundComponent, startAutoRefresh } from 'core';
import { BibliaStore } from '../biblia-store';
import { ReadingRow, capitulo, cls, pct, proximo, rotuloVezes, tipo, vezes } from '../model';

@Component({
  selector: 'biblia-hoje',
  templateUrl: './biblia-hoje.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, BackgroundComponent],
})
export class BibliaHoje {
  readonly store = inject(BibliaStore);

  /** Enquanto salva, a renovação automática não re-pinta a tela. */
  readonly saving = signal(false);
  readonly aviso = signal('');
  readonly flash = signal(false);

  readonly atual = computed(() => proximo(this.store.rows()));
  readonly lidos = this.store.lidos;
  readonly total = computed(() => this.store.rows().length);
  readonly percentual = computed(() => pct(this.lidos(), this.total()));
  readonly dia = computed(() => this.lidos() + 1);

  readonly cap = (r: ReadingRow) => capitulo(r);
  readonly cor = (r: ReadingRow) => cls(r);
  readonly rotulo = (r: ReadingRow) => tipo(r);
  /** "lido 3 vezes", ou '' quando o texto ainda nunca foi concluído. */
  readonly lidas = (r: ReadingRow) => rotuloVezes(vezes(r));

  constructor() {
    void this.carregar();
    startAutoRefresh({
      refresh: () => this.carregar(),
      age: this.store.age,
      mayRefresh: () => !this.saving(),
    });
  }

  async carregar(): Promise<void> {
    const r = await this.store.load();
    if (this.store.error()) return;
    this.aviso.set(r.live ? '' : 'Sem conexão com a planilha — mostrando o último registro salvo.');
  }

  async marcar(row: number): Promise<void> {
    if (this.saving()) return;
    this.saving.set(true);
    try {
      await this.store.marcar(row);
      this.aviso.set('');
    } catch (e) {
      this.aviso.set('Não foi possível salvar: ' + (e instanceof Error ? e.message : String(e)));
    }
    this.saving.set(false);
    if (!this.aviso()) {
      this.flash.set(true);
      setTimeout(() => this.flash.set(false), 600);
    }
  }

  readonly rotuloBotao = computed(() => (this.saving() ? 'Salvando…' : 'Marcar como lido'));
}
