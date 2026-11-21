/* ============================================================
   GROUPS EDIT — tela "Editar grupos"
   Ao mudar a cor de um grupo, grava em TODOS os links do grupo na
   planilha. Arrastar no seletor só mostra a prévia; gravar acontece
   quando o seletor fecha (change) ou no dado de sorteio.
   Portado de javascript/js_edicao_grupo.js.
   ============================================================ */

import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BackgroundComponent, IconComponent, randomColor, startAutoRefresh, toHex } from 'core';
import { LinksStore } from '../links-store';

interface LinhaGrupo {
  nome: string;
  cor: string;
  count: number;
  /** Prévia do seletor enquanto arrasta; null quando mostra a cor gravada. */
  previa: string | null;
}

@Component({
  selector: 'groups-edit',
  templateUrl: './groups-edit.html',
  styleUrl: './groups-edit.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, BackgroundComponent, IconComponent],
})
export class GroupsEdit {
  readonly store = inject(LinksStore);

  private readonly previos = signal<Record<string, string>>({});
  /** Grupo com gravação em andamento — a lista inteira congela um instante. */
  readonly gravando = signal<string | null>(null);
  private readonly estados = signal<Record<string, string>>({});
  private readonly erros = signal<Record<string, string>>({});

  constructor() {
    void this.store.load(false);
    startAutoRefresh({
      refresh: () => this.store.load(false),
      age: this.store.age,
      mayRefresh: () => this.podeRenovar(),
    });
  }

  readonly linhas = computed<LinhaGrupo[]>(() =>
    [...this.store.groups()].map(([nome, g]) => ({
      nome,
      cor: g.cor,
      count: g.count,
      previa: this.previos()[nome] ?? null,
    })),
  );

  /** Cor exibida na linha: a prévia arrastada, senão a gravada. */
  corDa(linha: LinhaGrupo): string {
    return linha.previa ?? linha.cor;
  }

  /** A mesma cor em #rrggbb — é o formato que <input type=color> aceita. */
  hexDa(linha: LinhaGrupo): string {
    return toHex(this.corDa(linha));
  }

  estadoDa(nome: string): string {
    if (this.gravando() === nome) return 'Salvando…';
    if (this.erros()[nome]) return '⚠️ ' + this.erros()[nome];
    return this.estados()[nome] ?? '';
  }

  erroEm(nome: string): boolean {
    return !!this.erros()[nome];
  }

  ocupada(): boolean {
    return this.gravando() !== null;
  }

  /**
   * Não renova a lista enquanto uma gravação está no ar ou o ponteiro
   * está dentro de um seletor de cor.
   */
  private podeRenovar(): boolean {
    if (this.gravando() !== null) return false;
    const lista = document.getElementById('lista-grupos');
    return !(lista && lista.contains(document.activeElement));
  }

  previa(nome: string, cor: string): void {
    this.previos.update((p) => ({ ...p, [nome]: cor }));
  }

  sortear(nome: string, corAtual: string): void {
    const outras = this.linhas()
      .filter((l) => l.nome !== nome)
      .map((l) => l.cor);
    const cor = randomColor(outras);
    this.previa(nome, cor);
    void this.salvarCor(nome, corAtual, cor);
  }

  /** Fechou o seletor: grava. */
  confirmar(nome: string, corAtual: string, cor: string): void {
    void this.salvarCor(nome, corAtual, cor);
  }

  private async salvarCor(nome: string, corAnterior: string, cor: string): Promise<void> {
    if (toHex(corAnterior) === toHex(cor)) return; // nada mudou
    this.gravando.set(nome);
    this.erros.update((e) => ({ ...e, [nome]: '' }));
    try {
      await this.store.setGroupColor(nome, cor);
      this.estados.update((s) => ({ ...s, [nome]: '✓ Salvo' }));
      setTimeout(() => {
        if (this.estados()[nome] === '✓ Salvo') this.estados.update((s) => ({ ...s, [nome]: '' }));
      }, 1800);
    } catch (e) {
      // volta para a cor anterior
      this.previa(nome, corAnterior);
      this.erros.update((err) => ({ ...err, [nome]: e instanceof Error ? e.message : String(e) }));
    } finally {
      this.previos.update((p) => {
        const resto = { ...p };
        delete resto[nome];
        return resto;
      });
      this.gravando.set(null);
    }
  }
}
