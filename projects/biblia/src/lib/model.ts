/* ============================================================
   MODEL — as linhas da planilha de leitura e as regras de fila
   Portado de biblia/js/js_api.js (parte de regras) e da leitura das
   colunas em cada tela.

   Colunas: nome · capitulo · vermelho · azul · lido
   Prioridade de leitura: marcador vermelho > marcador azul > regular.
   ============================================================ */

export interface ReadingRow {
  row: number;
  nome: string;
  capitulo: string;
  vermelho: string;
  azul: string;
  lido: string;
}

/** A planilha devolve chaves livres; aqui elas viram campos nomeados, um a um. */
export function mapReadingRow(obj: Record<string, unknown>, row: number): ReadingRow {
  const s = (v: unknown) => String(v ?? '').trim();
  return {
    row,
    nome: s(obj['nome']),
    capitulo: s(obj['capitulo']),
    vermelho: s(obj['vermelho']),
    azul: s(obj['azul']),
    lido: s(obj['lido']),
  };
}

export const isLido = (r: ReadingRow): boolean => r.lido === 'Sim';

/** 0 = vermelho, 1 = azul, 2 = regular. */
export const prioridade = (r: ReadingRow): number =>
  r.vermelho === 'Sim' ? 0 : r.azul === 'Sim' ? 1 : 2;

export const tipo = (r: ReadingRow): string =>
  ['Marcador vermelho', 'Marcador azul', 'Leitura regular'][prioridade(r)]!;

/** Classe de cor usada nas tags e nas barras. */
export const cls = (r: ReadingRow): 'r' | 'b' | '' => (['r', 'b', ''] as const)[prioridade(r)]!;

/** "1-12" vira "1–12" (o traço da planilha é feio demais no título). */
export const capitulo = (r: ReadingRow): string => String(r.capitulo || '').replace('-', '–');

export const pct = (a: number, b: number): number => (b ? Math.round((a / b) * 100) : 0);

/** Próximo texto não lido: maior prioridade primeiro, mantendo a ordem da planilha. */
export const proximo = (rows: ReadingRow[]): ReadingRow | undefined =>
  rows.filter((r) => !isLido(r)).sort((a, b) => prioridade(a) - prioridade(b) || a.row - b.row)[0];

/** As cinco colunas editáveis, na ordem que o script espera. */
export const VALORES = (r: ReadingRow): string[] => [r.nome, r.capitulo, r.vermelho, r.azul, r.lido];
