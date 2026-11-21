/* ============================================================
   BIBLIA TABELA — editar, excluir e adicionar linhas
   Abre com o cache e se renova sozinha — mas nunca por cima de uma
   edição em andamento: linha suja ou campo em foco na tabela segura a
   sincronização até você salvar.
   Portado de biblia/js/js_tabela.js.
   ============================================================ */

import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  effect,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { startAutoRefresh } from 'core';
import { BibliaStore } from '../biblia-store';
import { ReadingRow, VALORES } from '../model';

/** Uma linha editável: as cinco colunas, na ordem que o script espera. */
class Linha {
  suja = false;
  salvando = false;
  constructor(
    readonly row: number,
    public valores: string[],
  ) {}
}

const SIM_NAO = ['Sim', 'Não'];
const SIM_PENDENTE = ['Sim', 'Pendente'];
const NOVA_LINHA = ['NOVO TEXTO', '1-1', 'Não', 'Não', 'Pendente'];

@Component({
  selector: 'biblia-tabela',
  templateUrl: './biblia-tabela.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
})
export class BibliaTabela {
  readonly store = inject(BibliaStore);
  private readonly cdr = inject(ChangeDetectorRef);

  linhas: Linha[] = [];
  readonly erro = signal('');
  readonly sync = signal('');

  readonly simNao = SIM_NAO;
  readonly simPendente = SIM_PENDENTE;

  constructor() {
    // a tabela é a tela que reage ao sinal de linhas reconstruindo os
    // objetos editáveis: os valores digitados vivem neles, não no store
    effect(() => this.reconstruir(this.store.rows()));
    void this.carregar();
    startAutoRefresh({ refresh: () => this.carregar(), age: this.store.age });
  }

  private reconstruir(rows: ReadingRow[]): void {
    this.linhas = rows.map((r) => new Linha(r.row, VALORES(r)));
    this.cdr.markForCheck();
  }

  /** true quando há algo não gravado: linha suja ou campo em foco na tabela. */
  private editando(): boolean {
    if (this.linhas.some((l) => l.suja)) return true;
    const tb = document.getElementById('tb-leitura');
    return !!(tb && tb.contains(document.activeElement));
  }

  async carregar(): Promise<void> {
    if (this.editando()) {
      this.sync.set(
        'Edição em andamento — a sincronização automática está pausada até você salvar.',
      );
      return;
    }
    const r = await this.store.load();
    if (this.store.error()) return;
    this.sync.set(r.live ? '' : 'Sem conexão com a planilha — linhas do último registro salvo.');
  }

  marcarSuja(linha: Linha): void {
    linha.suja = true;
    this.erro.set('');
  }

  /** Classe de cor do <select>: só pinta quando o valor é "Sim". */
  classeSel(valor: string, cor: string): string {
    return valor === 'Sim' ? `sim ${cor}` : '';
  }

  /** Toda escrita: mostra "Salvando…", grava e volta com a planilha inteira. */
  private async gravar(label: string, escrita: () => Promise<void>, linha?: Linha): Promise<void> {
    this.erro.set('');
    if (linha) linha.salvando = true;
    try {
      await escrita();
      if (linha) linha.suja = false;
      this.sync.set('');
    } catch (e) {
      this.erro.set(`Erro ao ${label}: ` + (e instanceof Error ? e.message : String(e)));
    }
    if (linha) linha.salvando = false;
  }

  salvar(linha: Linha): void {
    void this.gravar('salvar', () => this.store.salvar(linha.row, [...linha.valores]), linha);
  }

  excluir(linha: Linha): void {
    if (!confirm('Excluir esta linha?')) return;
    void this.gravar('excluir', () => this.store.excluir(linha.row), linha);
  }

  adicionar(): void {
    void this.gravar('adicionar', () => this.store.adicionar([...NOVA_LINHA]));
  }
}
