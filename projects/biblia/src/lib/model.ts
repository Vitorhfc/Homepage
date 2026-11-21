/* ============================================================
   MODEL — as linhas da planilha de leitura e as regras de fila
   Portado de biblia/js/js_api.js (parte de regras) e da leitura das
   colunas em cada tela.

   Aba HISTORICOLEITURA:
     nome · capitulos · marcador_vermelho · marcador_azul · lidos · data_leitura

   Prioridade: marcador vermelho > marcador azul > regular.

   `data_leitura` (coluna G) é o histórico das leituras completas do
   livro: uma data por vez que ele foi lido inteiro, então a quantidade
   de datas É o número de vezes lido.

   As datas são gravadas como texto `dd/mm/aaaa` separadas por ponto e
   vírgula — e isso não é capricho. O script trata a coluna como data e
   converte tudo que começa com `aaaa-mm-dd` em uma célula de data só,
   o que jogaria fora o resto da lista. `15/05/2026` não casa com aquele
   formato e a lista inteira sobrevive, na célula de texto.
   ============================================================ */

import { type Linha } from 'core';

export interface ReadingRow {
  row: number;
  nome: string;
  capitulos: string;
  vermelho: string;
  azul: string;
  lido: string;
  /** Datas de leitura completa, mais antiga primeiro. */
  leituras: string[];
}

/** O que se escreve na aba — o número da linha vem à parte. */
export interface ReadingDraft {
  nome: string;
  capitulos: string;
  vermelho: string;
  azul: string;
  lido: string;
  leituras: string[];
}

/** A planilha devolve chaves livres; aqui elas viram campos nomeados, um a um. */
export function mapReadingRow(l: Linha): ReadingRow {
  const s = (coluna: string) => l.valores[coluna] ?? '';
  return {
    row: l.row,
    nome: s('nome'),
    capitulos: s('capitulos'),
    vermelho: s('marcador_vermelho'),
    azul: s('marcador_azul'),
    lido: s('lidos'),
    leituras: dividirDatas(s('data_leitura')),
  };
}

export const draftDe = (r: ReadingRow): ReadingDraft => ({
  nome: r.nome,
  capitulos: r.capitulos,
  vermelho: r.vermelho,
  azul: r.azul,
  lido: r.lido,
  leituras: [...r.leituras],
});

/** Campos internos → colunas da aba. */
export function readingPayload(d: ReadingDraft): Record<string, string> {
  return {
    nome: d.nome,
    capitulos: d.capitulos,
    marcador_vermelho: d.vermelho,
    marcador_azul: d.azul,
    lidos: d.lido,
    data_leitura: juntarDatas(d.leituras),
  };
}

/* ---------- o histórico de datas ---------- */

/** `2026-05-15;15/05/2026` → ['15/05/2026'] — aceita os dois formatos, sem repetida. */
export function dividirDatas(texto: string): string[] {
  const vistas = new Set<string>();
  const out: string[] = [];
  for (const parte of texto.split(';')) {
    const data = normalizarData(parte);
    if (!data || vistas.has(data)) continue;
    vistas.add(data);
    out.push(data);
  }
  return out;
}

export const juntarDatas = (datas: string[]): string => datas.map(normalizarData).join(';');

/** `aaaa-mm-dd` (célula de data) e `d/m/aaaa` viram `dd/mm/aaaa`; o resto passa como veio. */
export function normalizarData(texto: string): string {
  const t = texto.trim();
  const iso = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  const bra = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (bra) return `${bra[1]!.padStart(2, '0')}/${bra[2]!.padStart(2, '0')}/${bra[3]}`;
  return t;
}

/** Data de hoje no formato da coluna. */
export function dataDeHoje(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** Quantas vezes o livro já foi lido por inteiro. */
export const vezes = (r: ReadingRow): number => r.leituras.length;

/* ---------- fila e prioridades ---------- */

export const isLido = (r: ReadingRow): boolean => r.lido === 'Sim';

/** 0 = vermelho, 1 = azul, 2 = regular. */
export const prioridade = (r: ReadingRow): number =>
  r.vermelho === 'Sim' ? 0 : r.azul === 'Sim' ? 1 : 2;

export const tipo = (r: ReadingRow): string =>
  ['Marcador vermelho', 'Marcador azul', 'Leitura regular'][prioridade(r)]!;

/** Classe de cor usada nas tags e nas barras. */
export const cls = (r: ReadingRow): 'r' | 'b' | '' => (['r', 'b', ''] as const)[prioridade(r)]!;

/** "1-12" vira "1–12" (o traço da planilha é feio demais no título). */
export const capitulo = (r: ReadingRow): string => String(r.capitulos || '').replace('-', '–');

export const pct = (a: number, b: number): number => (b ? Math.round((a / b) * 100) : 0);

/** Próximo texto não lido: maior prioridade primeiro, mantendo a ordem da planilha. */
export const proximo = (rows: ReadingRow[]): ReadingRow | undefined =>
  rows.filter((r) => !isLido(r)).sort((a, b) => prioridade(a) - prioridade(b) || a.row - b.row)[0];

/** Texto de "1 vez" / "3 vezes"; vazio quando nunca foi lido. */
export function rotuloVezes(n: number): string {
  if (!n) return '';
  return n === 1 ? 'lido 1 vez' : `lido ${n} vezes`;
}
