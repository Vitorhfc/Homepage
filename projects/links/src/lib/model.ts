/* ============================================================
   MODEL — as linhas da planilha e as regras de grupo
   Portado de mapRow/buildGroups/sortItems de js_global.js e
   js_googlesheets.js.

   Aba LINKS:  nome · link · cor · icone · data_adicao · categoria
               · descricao · pagina

   `pagina` (coluna H) é a página da homepage em que o card aparece.
   Guarda o nome inteiro, separados por ponto e vírgula — um link pode
   estar em mais de uma página, e as páginas não precisam existir em
   lugar nenhum: aparecem na medida em que os links as citam.
   ============================================================ */

import { NEUTRAL, asHex, cmp, fallbackColor, type Linha } from 'core';

/** Uma linha da planilha, já no formato interno. */
export interface LinkItem {
  row: number;
  nome: string;
  link: string;
  cor: string;
  icone: string;
  dt: string;
  categoria: string;
  descricao: string;
  paginas: string[];
}

/** O que se escreve na planilha — o número da linha não vem daqui. */
export type LinkDraft = Omit<LinkItem, 'row'>;

export interface LinkGroup {
  cor: string;
  count: number;
}

export type SortMode = 'grupo' | 'az';

/**
 * Coluna da planilha → campo interno. Explícito, propriedade por
 * propriedade: se o cabeçalho mudar, aparece aqui e em mais lugar nenhum.
 * As chaves já chegam normalizadas do SheetsClient.
 */
export function mapLinkRow(l: Linha): LinkItem {
  const s = (coluna: string) => l.valores[coluna] ?? '';
  return {
    row: l.row,
    nome: s('nome'),
    link: s('link'),
    cor: s('cor'),
    icone: s('icone'),
    dt: s('data_adicao'),
    categoria: s('categoria'),
    descricao: s('descricao'),
    paginas: dividirPaginas(s('pagina')),
  };
}

/**
 * Campos internos → colunas da aba.
 *
 * `data_adicao` só vai quando a pessoa escolheu uma data: em branco, a
 * chave fica de fora e o script decide — no add ele carimba o dia de
 * hoje, no update ele deixa a data que já estava na planilha.
 */
export function linkPayload(d: LinkDraft): Record<string, string> {
  const data: Record<string, string> = {
    nome: d.nome,
    link: d.link,
    cor: d.cor,
    icone: d.icone,
    categoria: d.categoria,
    descricao: d.descricao,
    pagina: d.paginas.join(';'),
  };
  if (d.dt) data['data_adicao'] = d.dt;
  return data;
}

/** `Trabalho; Estudos ;trabalho` → ['Trabalho', 'Estudos'] — sem repetida. */
export function dividirPaginas(texto: string): string[] {
  const vistas = new Set<string>();
  const out: string[] = [];
  for (const parte of texto.split(';')) {
    const nome = parte.trim();
    const chave = nome.toLowerCase();
    if (!nome || vistas.has(chave)) continue;
    vistas.add(chave);
    out.push(nome);
  }
  return out;
}

/**
 * Monta os grupos a partir das linhas. A cor do grupo é a mais frequente
 * na coluna Cor entre os links dele. Map já ordenado A–Z.
 */
export function buildGroups(list: LinkItem[]): Map<string, LinkGroup> {
  const tmp = new Map<string, { count: number; cores: Map<string, number> }>();
  list.forEach((i) => {
    if (!i.categoria) return;
    let g = tmp.get(i.categoria);
    if (!g) {
      g = { count: 0, cores: new Map() };
      tmp.set(i.categoria, g);
    }
    g.count++;
    const h = asHex(i.cor);
    if (h) g.cores.set(h, (g.cores.get(h) ?? 0) + 1);
  });

  const out = new Map<string, LinkGroup>();
  [...tmp.keys()].sort(cmp).forEach((nome) => {
    const g = tmp.get(nome)!;
    const top = [...g.cores.entries()].sort((a, b) => b[1] - a[1])[0];
    out.set(nome, { cor: top ? top[0] : fallbackColor(nome), count: g.count });
  });
  return out;
}

/** 'grupo' agrupa por categoria (sem grupo por último); 'az' ordena tudo por nome. */
export const ORDENADORES: Record<SortMode, (list: LinkItem[]) => LinkItem[]> = {
  grupo: (list) =>
    [...list].sort(
      (a, b) =>
        Number(!a.categoria) - Number(!b.categoria) ||
        cmp(a.categoria, b.categoria) ||
        cmp(a.nome, b.nome),
    ),
  az: (list) => [...list].sort((a, b) => cmp(a.nome, b.nome) || cmp(a.categoria, b.categoria)),
};

/** Cor de um card: a do grupo, ou a neutra para quem está sem grupo. */
export function corDoLink(item: LinkItem, groups: Map<string, LinkGroup>): string {
  return (item.categoria && groups.get(item.categoria)?.cor) || NEUTRAL;
}
