/* ============================================================
   SHEETS CLIENT — o único lugar que fala com o Apps Script.

   Todas as abas da planilha passam por aqui; o que muda de uma para a
   outra é só o nome da aba. Assim o contrato do script (abaixo) fica
   escrito uma vez:

     GET  ?token=&aba=&action=list     → { ok, rows:[{_row, …}] }
     POST corpo JSON {token, aba, action, row, data, list}

   Ler é GET; escrever é POST com Content-Type text/plain, que é "pedido
   simples" e pula o preflight — o Apps Script não responde ao OPTIONS.
   O /exec responde 302 apontando para o googleusercontent e o fetch
   segue o redirecionamento sozinho.

   O script devolve o cabeçalho como veio na planilha e um `_row` fora do
   resto. Aqui toda linha já chega pronta para o modelo: `row` numérico e
   colunas em texto com o nome normalizado (minúsculo, sem acento), para
   `Data_Adicao` e `data_adicao` serem a mesma coisa.

   Sem URL de escrita cai na gviz (planilha pública, somente leitura).
   ============================================================ */

import { Injectable, computed, inject } from '@angular/core';
import { norm } from '../util/text';
import {
  ABA_AGENDA,
  ABA_LEITURA,
  ABA_LINKS,
  PRECISA_CONFIG,
  SheetsStore,
  type PlanilhaConfig,
} from './sheets';

/** Uma linha da planilha, já no formato que os modelos consomem. */
export interface Linha {
  /** Número da linha na grade (o `_row` do script). 0 se a resposta não trouxe. */
  row: number;
  /** Colunas pelo nome normalizado. sempre string — nunca undefined. */
  valores: Record<string, string>;
}

export const SEM_ESCRITA =
  'Esta planilha está em modo somente leitura: informe o App da Web (URL /exec) na configuração para poder editar.';

@Injectable({ providedIn: 'root' })
export class SheetsClient {
  private readonly sheets = inject(SheetsStore);

  /** Lido a cada chamada: o que for salvo em /config vale na hora. */
  private readonly cfg = computed(() => this.sheets.planilha());

  readonly podeEscrever = this.sheets.podeEscrever;

  /** Todas as linhas de uma aba. */
  async list(aba: string): Promise<Linha[]> {
    const cfg = this.cfg();
    if (cfg.appsScriptUrl) {
      const q = new URLSearchParams({ token: cfg.token, aba, action: 'list' });
      return lerLinhas(await pedirJson(`${cfg.appsScriptUrl}?${q}`)) ?? [];
    }
    if (cfg.sheetId) return listarGviz(cfg.sheetId, aba);
    throw new Error(PRECISA_CONFIG);
  }

  /**
   * Escrita. Sempre pede as linhas de volta (`list: true`) para a tela
   * repintar sem um segundo pedido; se o script responder sem elas, o
   * próprio cliente relista — só nesse caso.
   *
   * `corpo` é o que a ação ler no payload: `{ data }` para add/update,
   * `{ row }` para delete, `{ categoria, cor }` para groupcolor…
   */
  async escrever(aba: string, acao: string, corpo: Record<string, unknown> = {}): Promise<Linha[]> {
    const cfg = this.cfg();
    if (!cfg.appsScriptUrl) throw new Error(SEM_ESCRITA);
    const j = await pedirJson(cfg.appsScriptUrl, {
      token: cfg.token,
      aba,
      action: acao,
      list: true,
      ...corpo,
    });
    return lerLinhas(j) ?? this.list(aba);
  }
}

/** Monta uma Linha a partir do objeto cru que o script devolveu. */
export function normalizarLinha(cru: Record<string, unknown>, row: number): Linha {
  const valores: Record<string, string> = {};
  for (const chave of Object.keys(cru)) {
    // _row vira `row`; `ok` é o sinalizador do envelope, não coluna
    if (chave === '_row' || chave === 'ok') continue;
    const v = cru[chave];
    valores[norm(chave)] = v === null || v === undefined ? '' : String(v).trim();
  }
  return { row, valores };
}

/** Lê o `_row` e normaliza cada linha; null quando a resposta não tem `rows`. */
function lerLinhas(j: Record<string, unknown>): Linha[] | null {
  const rows = j['rows'];
  if (!Array.isArray(rows)) return null;
  return rows.map((r) => {
    const cru = (r ?? {}) as Record<string, unknown>;
    return normalizarLinha(cru, Number(cru['_row'] ?? 0) || 0);
  });
}

/** Faz o pedido (GET com `?…` já na url, POST com corpo) e devolve o JSON. */
async function pedirJson(
  url: string,
  corpo?: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  let r: Response;
  try {
    r = await fetch(
      url,
      corpo
        ? {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(corpo),
          }
        : undefined,
    );
  } catch {
    throw new Error('A planilha não respondeu — confira a conexão e o endereço do Apps Script.');
  }

  const txt = await r.text();
  let j: unknown;
  try {
    j = JSON.parse(txt);
  } catch {
    // um /exec apagado ou não publicado devolve HTML, não JSON
    throw new Error(
      `O Apps Script respondeu algo que não é JSON (HTTP ${r.status}). A implantação existe e está publicada para "qualquer pessoa"?`,
    );
  }
  const obj = (j ?? {}) as Record<string, unknown>;
  if (obj['error']) throw new Error(String(obj['error']));
  return obj;
}

/** Somente leitura: planilha compartilhada com "qualquer pessoa com o link". */
async function listarGviz(sheetId: string, aba: string): Promise<Linha[]> {
  const q = new URLSearchParams({ tqx: 'out:json', headers: '1', sheet: aba });
  const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheetId)}/gviz/tq?${q}`;
  const txt = await (await fetch(url)).text();
  const m = txt.match(/setResponse\(([\s\S]*)\);?\s*$/);
  if (!m) {
    throw new Error(
      'Não consegui ler a planilha. Verifique o ID e o compartilhamento ("qualquer pessoa com o link").',
    );
  }
  const t = (JSON.parse(m[1]!) as { table: GvizTable }).table;
  const cols = t.cols.map((c) => norm(c.label));
  // headers=1: a linha 1 é o cabeçalho, então os dados começam na 2
  return t.rows
    .map((rw, i) => {
      const cru: Record<string, unknown> = {};
      cols.forEach((c, idx) => {
        const cell = rw.c[idx];
        cru[c] = cell ? (cell.f ?? cell.v ?? '') : '';
      });
      return normalizarLinha(cru, i + 2);
    })
    .filter((l) => Object.values(l.valores).some((v) => v !== ''));
}

interface GvizTable {
  cols: { label: string }[];
  rows: { c: ({ f?: string; v?: string | number } | null)[] }[];
}

/* ------------------------------------------------------------
   SONDA — usada só na tela /config para dar feedback na hora
   ("achei N linhas nesta aba") em vez de mandar a pessoa salvar às
   cegas. Segue exatamente o caminho do SheetsClient, senão mente.
   ------------------------------------------------------------ */

export interface SondaAbas {
  links: string;
  leitura: string;
  agenda: string;
}

export async function sondaPlanilha(cfg: PlanilhaConfig): Promise<SondaAbas> {
  const [links, leitura, agenda] = await Promise.all([
    sondaAba(cfg, ABA_LINKS),
    sondaAba(cfg, ABA_LEITURA),
    sondaAba(cfg, ABA_AGENDA),
  ]);
  return { links, leitura, agenda };
}

async function sondaAba(cfg: PlanilhaConfig, aba: string): Promise<string> {
  if (!cfg.appsScriptUrl && !cfg.sheetId) return 'sem ID e sem Web App';
  try {
    if (cfg.appsScriptUrl) {
      const q = new URLSearchParams({ token: cfg.token, aba, action: 'list' });
      const j = await pedirJson(`${cfg.appsScriptUrl}?${q}`);
      return contagem(lerLinhas(j), 'Web App');
    }
    return `${(await listarGviz(cfg.sheetId, aba)).length} linha(s) via gviz (planilha pública)`;
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

function contagem(linhas: Linha[] | null, de: string): string {
  const n = linhas?.length ?? 0;
  return `${n} linha${n === 1 ? '' : 's'} via ${de}`;
}
