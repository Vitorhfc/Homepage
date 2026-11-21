/* ============================================================
   CONFIG — o que sobra de específico da lib de links.

   Onde fica a planilha (sheetId / appsScriptUrl / token) deixou de ser
   problema daqui: é contrato compartilhado e vive em core, em
   lib/config/sheets.ts, alimentado pelo app.config.ts a partir de
   projects/app/src/environments/secrets.ts. O que resta é a mensagem
   de quem abre a tela de edição sem URL de escrita.
   ============================================================ */

export const NO_URL =
  'Para editar, preencha appsScriptUrl e token em projects/app/src/environments/secrets.ts.';
