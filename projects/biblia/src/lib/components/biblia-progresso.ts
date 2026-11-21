/* ============================================================
   BIBLIA PROGRESSO — total, por marcador e por livro
   Abre com o que está no localStorage e se renova sozinha.
   Portado de biblia/js/js_progresso.js.
   ============================================================ */

import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { startAutoRefresh } from 'core';
import { BibliaStore } from '../biblia-store';
import { ReadingRow, capitulo, isLido, pct, prioridade, rotuloVezes, vezes } from '../model';

interface Stat {
  rotulo: string;
  cor: string;
  lidos: number;
  total: number;
  percentual: number;
}

interface Livro {
  nome: string;
  lidos: number;
  total: number;
  percentual: number;
  /** "lido 2 vezes" — vazio quando algum trecho do livro nunca foi concluído. */
  lidas: string;
  capitulos: { nome: string; lido: boolean }[];
}

const ROTULOS = ['Marcador vermelho', 'Marcador azul', 'Leitura regular'];
const CORES = ['r', 'b', ''];

@Component({
  selector: 'biblia-progresso',
  templateUrl: './biblia-progresso.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BibliaProgresso {
  readonly store = inject(BibliaStore);
  readonly aviso = signal('');

  readonly percentual = computed(() => pct(this.store.lidos(), this.store.rows().length));
  readonly pendentes = computed(() => this.store.rows().length - this.store.lidos());

  /** Uma caixa por marcador, na ordem de prioridade. */
  readonly porMarcador = computed<Stat[]>(() =>
    [0, 1, 2].map((p) => {
      const grupo = this.store.rows().filter((r) => prioridade(r) === p);
      const lidos = grupo.filter(isLido).length;
      return {
        rotulo: ROTULOS[p]!,
        cor: CORES[p]!,
        lidos,
        total: grupo.length,
        percentual: pct(lidos, grupo.length),
      };
    }),
  );

  /** Uma caixa por livro, na ordem em que aparecem na planilha. */
  readonly porLivro = computed<Livro[]>(() => {
    const nomes: string[] = [];
    for (const r of this.store.rows()) if (!nomes.includes(r.nome)) nomes.push(r.nome);
    return nomes.map((nome) => {
      const grupo = this.store.rows().filter((r) => r.nome === nome);
      const lidos = grupo.filter(isLido).length;
      // um livro só está lido por inteiro quando todos os trechos dele estão:
      // o número de voltas completas é o histórico do trecho mais atrasado
      const voltas = Math.min(...grupo.map(vezes));
      return {
        nome,
        lidos,
        total: grupo.length,
        percentual: pct(lidos, grupo.length),
        lidas: rotuloVezes(voltas),
        capitulos: grupo.map((r: ReadingRow) => ({ nome: capitulo(r), lido: isLido(r) })),
      };
    });
  });

  constructor() {
    void this.carregar();
    startAutoRefresh({ refresh: () => this.carregar(), age: this.store.age });
  }

  async carregar(): Promise<void> {
    const r = await this.store.load();
    if (this.store.error()) return;
    this.aviso.set(r.live ? '' : 'Sem conexão com a planilha — números do último registro salvo.');
  }
}
