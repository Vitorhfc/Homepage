/* ============================================================
   SHEETS — onde fica cada planilha.

   A fonte da verdade é o SheetsStore, que lê de localStorage. Foi o
   jeito de publicar este repositório sem credencial nenhuma: quem
   abre a homepage configura as próprias planilhas na tela /config, e
   o valor fica só naquele navegador.

   Os InjectionToken continuam aqui como *semente*: servem para teste e
   para um build que já nasça apontado para uma planilha (providers em
   app.config.ts). A ordem de resolução é sempre

     localStorage  >  semente do token  >  vazio

   e "vazio" é um estado legítimo: as telas então mandam configurar.
   ============================================================ */

import { Injectable, InjectionToken, Provider, computed, inject, signal } from '@angular/core';

export interface LinksSheetConfig {
  /** ID da planilha: docs.google.com/spreadsheets/d/ESTE_TRECHO/edit */
  sheetId: string;
  /** URL do Web App do Apps Script (termina com /exec). Vazio = somente leitura. */
  appsScriptUrl: string;
  /** Mesmo token definido no Code.gs. */
  token: string;
}

export const EMPTY_LINKS_SHEET: LinksSheetConfig = {
  sheetId: '',
  appsScriptUrl: '',
  token: '',
};

export const LINKS_SHEET = new InjectionToken<LinksSheetConfig>('links.sheet', {
  factory: () => EMPTY_LINKS_SHEET,
});

/** URL do App da Web da planilha "Textos Bíblicos". */
export const BIBLIA_URL = new InjectionToken<string>('biblia.url', {
  factory: () => '',
});

/** Semente de build/teste — o que o usuário digitar em /config ganha. */
export function provideLinksSheet(config: Partial<LinksSheetConfig>): Provider {
  return { provide: LINKS_SHEET, useValue: { ...EMPTY_LINKS_SHEET, ...config } };
}

/** Semente de build/teste — o que o usuário digitar em /config ganha. */
export function provideBibliaSheet(url: string): Provider {
  return { provide: BIBLIA_URL, useValue: url };
}

export const PRECISA_CONFIG =
  'Nenhuma planilha configurada neste navegador. Abra Configuração e informe o endereço da planilha.';

/** De onde veio o valor em uso — exibido na tela /config. */
export type OrigemConfig = 'navegador' | 'semente' | 'nenhuma';

interface ConfigSalvo {
  links?: Partial<LinksSheetConfig>;
  biblia?: string;
}

/**
 * Aceita o endereço inteiro da planilha e devolve só o ID.
 * `.../spreadsheets/d/1w5L.../edit#gid=0` → `1w5L...`
 */
export function extrairSheetId(texto: string): string {
  const t = texto.trim();
  const m = t.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (m) return m[1]!;
  // já era só o ID; aspas e espaços não deveriam entrar
  return t.replace(/^["']|["']$/g, '').replace(/\s+/g, '');
}

/** Tira o que é ruído de colar da barra de endereços. */
export function normalizarExecUrl(texto: string): string {
  return texto.trim().replace(/\s+/g, '');
}

@Injectable({ providedIn: 'root' })
export class SheetsStore {
  private readonly seedLinks = inject(LINKS_SHEET);
  private readonly seedBiblia = inject(BIBLIA_URL);

  private readonly chave = 'homepage_planilha_v1';

  /** null quando o navegador nunca configurou nada. */
  private readonly gravado = signal<ConfigSalvo | null>(this.ler());

  readonly links = computed<LinksSheetConfig>(() => {
    const g = this.gravado()?.links;
    return g ? { ...EMPTY_LINKS_SHEET, ...this.seedLinks, ...g } : this.seedLinks;
  });

  readonly biblia = computed<string>(() => this.gravado()?.biblia?.trim() || this.seedBiblia);

  readonly origem = computed<OrigemConfig>(() => {
    if (this.gravado()) return 'navegador';
    const c = this.links();
    if (c.sheetId || c.appsScriptUrl || this.biblia()) return 'semente';
    return 'nenhuma';
  });

  /** Há pelo menos uma planilha apontada — links ou bíblia. */
  readonly configurado = computed(
    () => !!(this.links().sheetId || this.links().appsScriptUrl || this.biblia()),
  );

  /** true quando dá para escrever na planilha de links. */
  readonly podeEscrever = computed(() => !!this.links().appsScriptUrl);

  /** Cópia pronta para preencher o formulário. */
  readonly formulario = computed<LinksSheetConfig & { biblia: string }>(() => ({
    ...this.links(),
    biblia: this.biblia(),
  }));

  salvar(valores: LinksSheetConfig & { biblia: string }): void {
    const proximo: ConfigSalvo = {
      links: {
        sheetId: extrairSheetId(valores.sheetId),
        appsScriptUrl: normalizarExecUrl(valores.appsScriptUrl),
        token: valores.token.trim(),
      },
      biblia: normalizarExecUrl(valores.biblia),
    };
    this.gravado.set(proximo);
    try {
      localStorage.setItem(this.chave, JSON.stringify(proximo));
    } catch {
      /* modo privado / cota cheia: a sessão atual ainda funciona */
    }
  }

  limpar(): void {
    this.gravado.set(null);
    try {
      localStorage.removeItem(this.chave);
    } catch {
      /* sem nada a limpar */
    }
  }

  private ler(): ConfigSalvo | null {
    try {
      const bruto = localStorage.getItem(this.chave);
      if (!bruto) return null;
      const obj = JSON.parse(bruto) as unknown;
      return obj && typeof obj === 'object' ? (obj as ConfigSalvo) : null;
    } catch {
      return null;
    }
  }
}

/**
 * Probe de leitura usado só na tela /config, para dar feedback na hora
 * ("achei N linhas") em vez de mandar a pessoa salvar às cegas.
 *
 * Tem que seguir exatamente o caminho das APIs, senão mente:
 * links lê pelo Web App quando há appsScriptUrl (a planilha pode ser
 * privada) e só cai na gviz pública em modo somente-leitura; bíblia lê
 * pelo Web App com ?data={"action":"list"}. Nunca lança — devolve a
 * mensagem, para os dois campos aparecerem preenchidos na tela.
 */
export async function sondaPlanilha(
  cfg: LinksSheetConfig,
  bibliaUrl: string,
): Promise<{ links: string; biblia: string }> {
  const links = cfg.appsScriptUrl
    ? await sonda(`${cfg.appsScriptUrl}?token=${encodeURIComponent(cfg.token)}`, (txt) =>
        linhas(JSON.parse(txt), 'Web App'),
      )
    : cfg.sheetId
      ? await sonda(
          `https://docs.google.com/spreadsheets/d/${encodeURIComponent(cfg.sheetId)}/gviz/tq?tqx=out:json&headers=1`,
          (txt) => linhasGviz(txt),
        )
      : 'sem ID e sem Web App';

  const biblia = bibliaUrl
    ? await sonda(
        `${bibliaUrl}?data=${encodeURIComponent(JSON.stringify({ action: 'list' }))}`,
        (txt) => linhas(JSON.parse(txt), 'Web App'),
      )
    : 'sem URL do App da Web';

  return { links, biblia };
}

/** Faz o pedido e transforma a resposta em uma frase; erro vira mensagem. */
async function sonda(url: string, ler: (texto: string) => string): Promise<string> {
  try {
    const r = await fetch(url);
    if (!r.ok) return `HTTP ${r.status} — não respondeu`;
    return ler(await r.text());
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

/** Resposta dos Web Apps deste projeto: { rows: [...] } ou { error: "…" }. */
function linhas(json: unknown, de: string): string {
  const j = json as { error?: string; rows?: unknown[] };
  if (j.error) return `o script respondeu: ${j.error}`;
  const n = j.rows?.length ?? 0;
  return `${n} linha${n === 1 ? '' : 's'} via ${de}`;
}

/** Resposta da gviz: o invólucro google.visualization.arrayToDataTable. */
function linhasGviz(txt: string): string {
  const m = txt.match(/setResponse\(([\s\S]*)\);?\s*$/);
  if (!m) return 'resposta inesperada — o ID está certo e a planilha está pública?';
  const n = (JSON.parse(m[1]!) as { table?: { rows?: unknown[] } }).table?.rows?.length ?? 0;
  return `${n} linha${n === 1 ? '' : 's'} via gviz (planilha pública)`;
}
