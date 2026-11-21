/* ============================================================
   CONFIG — o que sobra de específico da lib de links.

   Onde fica a planilha (sheetId / appsScriptUrl / token) não é problema
   daqui: é contrato compartilhado, vive em core/lib/config/sheets.ts e é
   preenchido pelo usuário na tela /config do app. O que resta é a frase
   que as telas de edição mostram quando não há URL de escrita.
   ============================================================ */

export const NO_URL =
  'Sem endereço de escrita configurado — dá para ver a planilha, mas não editá-la.';
