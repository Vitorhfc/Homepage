/* ============================================================
   LINKS EDIT — tela "Editar links"
   Formulário de um lado, tabela do outro.

   Regra que já era do script: o GRUPO define a cor. O link grava a
   cor do grupo na coluna Cor. A renovação automática fica pausada
   enquanto houver algo digitado ou uma edição aberta.
   Portado de javascript/js_edicao_links.js.
   ============================================================ */

import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  BackgroundComponent,
  IconComponent,
  NEUTRAL,
  cmp,
  fmtDate,
  norm,
  randomColor,
  startAutoRefresh,
  toHex,
  todayISO,
  toInputDate,
} from 'core';
import { LinkDraft, ORDENADORES, SortMode, dividirPaginas } from '../model';
import { LinksStore } from '../links-store';

/** Valor especial do <select> para "criar um grupo novo". */
const NOVO = '__novo__';

interface FormState {
  nome: string;
  link: string;
  icone: string;
  descricao: string;
  dt: string;
  /** '' = sem grupo · NOVO = criar · resto = nome de um grupo existente. */
  grupo: string;
  novoNome: string;
  novaCor: string;
  /** Páginas em que o card aparece, como se digita: `Início; Estudos`. */
  paginas: string;
}

const FORM_VAZIO: FormState = {
  nome: '',
  link: '',
  icone: '',
  descricao: '',
  dt: '',
  grupo: '',
  novoNome: '',
  novaCor: '#8aa4ff',
  paginas: '',
};

@Component({
  selector: 'links-edit',
  templateUrl: './links-edit.html',
  styleUrl: './links-edit.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, BackgroundComponent, IconComponent],
})
export class LinksEdit {
  readonly store = inject(LinksStore);
  readonly NOVO = NOVO;

  readonly form = signal<FormState>(FORM_VAZIO);
  readonly editingRow = signal<number | null>(null);
  readonly msg = signal('');
  readonly msgTabela = signal('');
  readonly salvando = signal(false);

  constructor() {
    void this.store.load(false);
    startAutoRefresh({
      refresh: () => this.store.load(false),
      age: this.store.age,
      mayRefresh: () => this.podeRenovar(),
    });
  }

  /* ---------- estado derivado do formulário ---------- */

  readonly groups = computed(() => this.store.groups());

  /** Grupo já existente que o nome digitado corresponde (sem acento/caixa). */
  readonly grupoCoincidente = computed<string | null>(() => {
    const alvo = norm(this.form().novoNome);
    if (!alvo) return null;
    for (const g of this.groups().keys()) if (norm(g) === alvo) return g;
    return null;
  });

  /** Só deixa escolher cor quando o grupo é realmente novo. */
  readonly podeEscolherCor = computed(
    () => this.form().grupo === NOVO && this.grupoCoincidente() === null,
  );

  /** Cor do quadradinho de prévia. */
  readonly corPreview = computed<string | null>(() => {
    const f = this.form();
    if (f.grupo === NOVO) {
      const m = this.grupoCoincidente();
      return m ? (this.groups().get(m)?.cor ?? null) : null;
    }
    return f.grupo ? (this.groups().get(f.grupo)?.cor ?? null) : null;
  });

  readonly hintGrupo = computed(() => {
    const m = this.grupoCoincidente();
    return m ? `O grupo "${m}" já existe — vai usar a cor dele.` : '';
  });

  readonly opcoesGrupo = computed(() => [
    { valor: '', rotulo: 'Sem grupo' },
    ...[...this.groups().keys()].map((g) => ({ valor: g, rotulo: g })),
    { valor: NOVO, rotulo: '＋ Novo grupo…' },
  ]);

  /** Nomes de página já usados por algum link — servem de sugestão no campo. */
  readonly paginasConhecidas = computed(() => {
    const nomes = new Set<string>();
    for (const i of this.store.items()) for (const p of i.paginas) nomes.add(p);
    return [...nomes].sort(cmp);
  });

  readonly titulo = computed(() => {
    const row = this.editingRow();
    return row === null ? 'Novo link' : `Editando linha ${row}`;
  });

  /* ---------- tabela (sempre por grupos, como no script antigo) ---------- */

  readonly linhas = computed(() => ORDENADORES.grupo(this.store.items()));
  readonly fmt = (v: string) => fmtDate(v);
  readonly corDoGrupo = (categoria: string) => this.groups().get(categoria)?.cor ?? NEUTRAL;

  /* ---------- ações ---------- */

  campo<K extends keyof FormState>(key: K, value: FormState[K]): void {
    this.form.update((f) => ({ ...f, [key]: value }));
  }

  trocarGrupo(valor: string): void {
    this.campo('grupo', valor);
    if (valor === NOVO && !this.form().novoNome) this.sortearCor();
  }

  sortearCor(): void {
    this.campo('novaCor', randomColor([...this.groups().values()].map((g) => g.cor)));
  }

  hoje(): void {
    this.campo('dt', todayISO());
  }

  limpar(): void {
    this.editingRow.set(null);
    this.form.set({ ...FORM_VAZIO });
    this.msg.set('');
  }

  editar(row: number): void {
    const i = this.store.items().find((x) => x.row === row);
    if (!i) return;
    this.editingRow.set(row);
    this.form.set({
      nome: i.nome,
      link: i.link,
      icone: i.icone,
      descricao: i.descricao,
      dt: toInputDate(i.dt),
      grupo: i.categoria,
      novoNome: '',
      novaCor: i.cor || '#8aa4ff',
      paginas: i.paginas.join('; '),
    });
    this.msg.set('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /** Lê grupo + cor do formulário. Lança se o novo grupo estiver sem nome. */
  private grupoDados(): { categoria: string; cor: string } {
    const f = this.form();
    if (f.grupo === '') return { categoria: '', cor: '' };
    if (f.grupo !== NOVO) {
      return { categoria: f.grupo, cor: this.groups().get(f.grupo)?.cor ?? f.novaCor };
    }
    const nome = f.novoNome.trim();
    if (!nome) throw new Error('Informe o nome do novo grupo.');
    const m = this.grupoCoincidente();
    if (m) return { categoria: m, cor: this.groups().get(m)?.cor ?? '' };
    return { categoria: nome, cor: toHex(f.novaCor) };
  }

  /** Dispara pelo submit do formulário: o `required` nativo já segura o envio inválido. */
  salvar(event: Event): void {
    event.preventDefault();
    void this.gravar();
  }

  private async gravar(): Promise<void> {
    if (this.salvando()) return;
    this.salvando.set(true);
    this.msg.set('Salvando…');
    try {
      const link = this.form().link.trim();
      if (!/^https?:\/\//i.test(link)) {
        throw new Error('O link precisa começar com http:// ou https://');
      }
      const g = this.grupoDados();
      const data: LinkDraft = {
        nome: this.form().nome.trim(),
        link,
        icone: this.form().icone.trim(),
        descricao: this.form().descricao.trim(),
        categoria: g.categoria,
        cor: g.cor,
        dt: this.form().dt,
        paginas: dividirPaginas(this.form().paginas),
      };
      const row = this.editingRow();
      await (row === null ? this.store.add(data) : this.store.update(row, data));
      this.limpar();
      this.msg.set('✅ Salvo!');
    } catch (e) {
      this.msg.set('⚠️ ' + mensagem(e));
    } finally {
      this.salvando.set(false);
    }
  }

  async excluir(row: number): Promise<void> {
    const i = this.store.items().find((x) => x.row === row);
    if (!confirm(`Excluir "${i?.nome ?? row}"?`)) return;
    try {
      await this.store.remove(row);
      if (this.editingRow() === row) this.limpar();
      this.msgTabela.set('');
    } catch (e) {
      this.msgTabela.set('⚠️ ' + mensagem(e));
    }
  }

  /**
   * A renovação automática não pode jogar a planilha por cima de um
   * trabalho não gravado: edição aberta, campo em foco ou texto digitado.
   */
  private podeRenovar(): boolean {
    if (this.editingRow() !== null) return false;
    const f = this.form();
    if (
      f.nome.trim() ||
      f.link.trim() ||
      f.icone.trim() ||
      f.descricao.trim() ||
      f.novoNome.trim() ||
      f.paginas.trim()
    ) {
      return false;
    }
    const form = document.getElementById('form-link');
    return !(form && form.contains(document.activeElement));
  }
}

function mensagem(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
