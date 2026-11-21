/* ============================================================
   MODEL — as linhas da planilha e as regras de grupo
   Portado de mapRow/buildGroups/sortItems de js_global.js e
   js_googlesheets.js.
   ============================================================ */

import { NEUTRAL, asHex, cmp, fallbackColor } from 'core';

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
}

/** O que se escreve na planilha (a linha vem depois). */
export type LinkDraft = Omit<LinkItem, 'row'>;

export interface LinkGroup {
  cor: string;
  count: number;
}

export type SortMode = 'grupo' | 'az';

/**
 * Coluna da planilha → campo interno. Explícito, propriedade por
 * propriedade: se o cabeçalho mudar, aparece aqui e em mais lugar nenhum.
 */
export function mapLinkRow(obj: Record<string, unknown>, row: number): LinkItem {
  const o: Record<string, unknown> = {};
  for (const k of Object.keys(obj)) o[normKey(k)] = obj[k];
  const s = (v: unknown) => String(v ?? '').trim();
  return {
    row,
    nome: s(o['nome']),
    link: s(o['link']),
    cor: s(o['cor']),
    icone: s(o['icone']),
    dt: (o['dt_adicao'] as string) ?? '',
    categoria: s(o['categoria']),
    descricao: s(o['descricao']),
  };
}

function normKey(k: string): string {
  return k.trim().toLowerCase().normalize('NFD').replace(/\p{Mn}/gu, '');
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
