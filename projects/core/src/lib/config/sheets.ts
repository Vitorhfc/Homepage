/* ============================================================
   SHEETS — onde fica a planilha.

   Uma planilha só, com três abas (LINKS · HISTORICOLEITURA ·
   AGENDAMENTOS) servidas por um único App da Web do Apps Script. As
   abas não são endereços diferentes: mudam só o parâmetro `aba` de cada
   chamada, que o SheetsClient acrescenta.

   A fonte da verdade é o SheetsStore, que lê de localStorage. Foi o
   jeito de publicar este repositório sem credencial nenhuma: quem abre
   a homepage configura a própria planilha na tela /config, e o valor
   fica só naquele navegador. O token + o /exec deixam qualquer pessoa
   escrever na planilha, então isso é dado do usuário, não código.

   O InjectionToken continua aqui como *semente*: serve para teste e
   para um build que já nasça apontado para uma planilha (provider em
   app.config.ts). A ordem de resolução é sempre

     localStorage  >  semente do token  >  vazio

   e "vazio" é um estado legítimo: as telas então mandam configurar.
   ============================================================ */

import { Injectable, InjectionToken, Provider, computed, inject, signal } from '@angular/core';

export interface PlanilhaConfig {
  /** ID da planilha: docs.google.com/spreadsheets/d/ESTE_TRECHO/edit */
  sheetId: string;
  /** URL do Web App do Apps Script (termina com /exec). Vazio = somente leitura. */
  appsScriptUrl: string;
  /** Mesmo token definido no Code.gs. */
  token: string;
}

export const EMPTY_PLANILHA: PlanilhaConfig = {
  sheetId: '',
  appsScriptUrl: '',
  token: '',
};

export const PLANILHA = new InjectionToken<PlanilhaConfig>('planilha', {
  factory: () => EMPTY_PLANILHA,
});

/** Semente de build/teste — o que o usuário digitar em /config ganha. */
export function providePlanilha(config: Partial<PlanilhaConfig>): Provider {
  return { provide: PLANILHA, useValue: { ...EMPTY_PLANILHA, ...config } };
}

/**
 * Nomes das abas, exatamente como na planilha. O script compara sem
 * acento e em minúsculas, então só de trocar o texto aqui já se aceita
 * outra grafia nos dois lados.
 */
export const ABA_LINKS = 'LINKS';
export const ABA_LEITURA = 'HISTORICOLEITURA';
export const ABA_AGENDA = 'AGENDAMENTOS';

export const PRECISA_CONFIG =
  'Nenhuma planilha configurada neste navegador. Abra Configuração e informe o endereço da planilha.';

/** De onde veio o valor em uso — exibido na tela /config. */
export type OrigemConfig = 'navegador' | 'semente' | 'nenhuma';

interface ConfigSalvo {
  planilha?: Partial<PlanilhaConfig>;
  /**
   * Formato anterior: uma planilha de links e outra de leitura, cada
   * uma com seu App da Web. Sobrou aqui só para migrar quem já tinha
   * configurado — o primeiro Salvar reescreve o valor no formato novo.
   */
  links?: Partial<PlanilhaConfig>;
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
  private readonly semente = inject(PLANILHA);

  private readonly chave = 'homepage_planilha_v1';

  /** null quando o navegador nunca configurou nada. */
  private readonly gravado = signal<ConfigSalvo | null>(this.ler());

  readonly planilha = computed<PlanilhaConfig>(() => {
    const g = this.gravado();
    // migra o valor salvo no formato antigo, que apontava para duas planilhas
    const atual = g?.planilha ?? g?.links;
    return atual ? { ...EMPTY_PLANILHA, ...this.semente, ...atual } : this.semente;
  });

  readonly origem = computed<OrigemConfig>(() => {
    if (this.gravado()) return 'navegador';
    const c = this.planilha();
    return c.sheetId || c.appsScriptUrl ? 'semente' : 'nenhuma';
  });

  /** Há pelo menos um endereço apontado (de escrita ou de leitura). */
  readonly configurado = computed(() => {
    const c = this.planilha();
    return !!(c.sheetId || c.appsScriptUrl);
  });

  /** true quando dá para escrever na planilha. */
  readonly podeEscrever = computed(() => !!this.planilha().appsScriptUrl);

  /** Cópia pronta para preencher o formulário. */
  readonly formulario = computed<PlanilhaConfig>(() => this.planilha());

  salvar(valores: PlanilhaConfig): void {
    const proximo: ConfigSalvo = {
      planilha: {
        sheetId: extrairSheetId(valores.sheetId),
        appsScriptUrl: normalizarExecUrl(valores.appsScriptUrl),
        token: valores.token.trim(),
      },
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
