/* ============================================================
   BIBLIA TABELA — editar, excluir e adicionar linhas
   Abre com o cache e se renova sozinha — mas nunca por cima de uma
   edição em andamento: linha suja ou campo em foco na tabela segura a
   sincronização até você salvar.
   Portado de biblia/js/js_tabela.js.

   A sexta coluna é o histórico de leituras completas do livro: as datas
   em dd/mm/aaaa, separadas por ponto e vírgula. O número ao lado é o
   tanto de vezes que ele já foi lido — e vem da mesma lista, então
   editar as datas aqui é editar o registro de leituras.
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
import { ReadingDraft, ReadingRow, dividirDatas, draftDe, rotuloVezes } from '../model';

/** Uma linha editável: os campos da aba mais o texto digitado na coluna de datas. */
class LinhaEditavel {
  suja = false;
  salvando = false;
  /** Deixa a pessoa digitar sem reformatar o texto a cada tecla. */
  datas: string;

  constructor(
    readonly row: number,
    readonly rascunho: ReadingDraft,
  ) {
    this.datas = rascunho.leituras.join(';');
  }

  /** O que vai para a planilha: as datas digitadas viram lista. */
  get draft(): ReadingDraft {
    return { ...this.rascunho, leituras: dividirDatas(this.datas) };
  }
}

const SIM_NAO = ['Sim', 'Não'];
const SIM_PENDENTE = ['Sim', 'Pendente'];
const NOVO_RASCUNHO: ReadingDraft = {
  nome: 'NOVO TEXTO',
  capitulos: '1-1',
  vermelho: 'Não',
  azul: 'Não',
  lido: 'Pendente',
  leituras: [],
};

@Component({
  selector: 'biblia-tabela',
  templateUrl: './biblia-tabela.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
})
export class BibliaTabela {
  readonly store = inject(BibliaStore);
  private readonly cdr = inject(ChangeDetectorRef);

  linhas: LinhaEditavel[] = [];
  readonly erro = signal('');
  readonly sync = signal('');

  readonly simNao = SIM_NAO;
  readonly simPendente = SIM_PENDENTE;

  readonly contagem = (l: LinhaEditavel) => rotuloVezes(l.draft.leituras.length);

  constructor() {
    // a tabela é a tela que reage ao sinal de linhas reconstruindo os
    // objetos editáveis: os valores digitados vivem neles, não no store
    effect(() => this.reconstruir(this.store.rows()));
    void this.carregar();
    startAutoRefresh({ refresh: () => this.carregar(), age: this.store.age });
  }

  private reconstruir(rows: ReadingRow[]): void {
    this.linhas = rows.map((r) => new LinhaEditavel(r.row, draftDe(r)));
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
    if (this.store.semConfig()) return;
    const r = await this.store.load();
    if (this.store.error()) return;
    this.sync.set(r.live ? '' : 'Sem conexão com a planilha — linhas do último registro salvo.');
  }

  marcarSuja(linha: LinhaEditavel): void {
    linha.suja = true;
    this.erro.set('');
  }

  /** Classe de cor do <select>: só pinta quando o valor é "Sim". */
  classeSel(valor: string, cor: string): string {
    return valor === 'Sim' ? `sim ${cor}` : '';
  }

  /** Toda escrita: mostra "Salvando…", grava e volta com a planilha inteira. */
  private async gravar(
    label: string,
    escrita: () => Promise<void>,
    linha?: LinhaEditavel,
  ): Promise<void> {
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

  salvar(linha: LinhaEditavel): void {
    void this.gravar('salvar', () => this.store.salvar(linha.row, linha.draft), linha);
  }

  excluir(linha: LinhaEditavel): void {
    if (!confirm('Excluir esta linha?')) return;
    void this.gravar('excluir', () => this.store.excluir(linha.row), linha);
  }

  adicionar(): void {
    void this.gravar('adicionar', () => this.store.adicionar({ ...NOVO_RASCUNHO }));
  }
}
