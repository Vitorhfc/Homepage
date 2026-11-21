/* ============================================================
   SHEETS — onde fica cada planilha.

   O contrato é compartilhado (o app precisa apontar as planilhas sem
   conhecer nada de dentro de links/ nem de biblia/), por isso mora em
   core e não nas libs. Se `app.config.ts` importasse
   `provideLinksSheet` de 'links', o import estático puxaria a lib
   inteira para o bundle inicial e as rotas `loadComponent` deixariam
   de adiantar.

   Os valores reais não entram no repositório: quem clona copia
   projects/app/src/environments/secrets.example.ts para secrets.ts.
   Sem esse arquivo os tokens ficam vazios e as telas mostram
   NO_SECRETS em vez de chamar uma URL pela metade.
   ============================================================ */

import { InjectionToken, Provider } from '@angular/core';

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

/** URL do App da Web da planilha "Textos Bíblicos". Vazio = sem configuração. */
export const BIBLIA_URL = new InjectionToken<string>('biblia.url', {
  factory: () => '',
});

export const NO_SECRETS =
  'Nenhuma planilha configurada. Copie projects/app/src/environments/secrets.example.ts ' +
  'para secrets.ts e preencha sheetId, appsScriptUrl e token.';

/** `providers: [provideLinksSheet(LINKS)]` — `{ ...EMPTY, ...config }`. */
export function provideLinksSheet(config: Partial<LinksSheetConfig>): Provider {
  return { provide: LINKS_SHEET, useValue: { ...EMPTY_LINKS_SHEET, ...config } };
}

/** `providers: [provideBibliaSheet(BIBLIA_URL_APP)]` */
export function provideBibliaSheet(url: string): Provider {
  return { provide: BIBLIA_URL, useValue: url };
}
