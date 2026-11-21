/* ============================================================
   SECRETS (modelo) — copie este arquivo para `secrets.ts` e preencha.

     cp projects/app/src/environments/secrets.example.ts \
        projects/app/src/environments/secrets.ts

   `secrets.ts` está no .gitignore: é o único lugar do projeto onde
   entram valores reais de planilha. `app.config.ts` importa este
   caminho, então sem o arquivo o build quebra com "Cannot find module
   './environments/secrets'" — é proposital, para ninguém publicar o
   token por engano.

   sheetId        docs.google.com/spreadsheets/d/<ISTO>/edit
   appsScriptUrl  Web App do Apps Script que grava na planilha de links
                  (publicado como "Qualquer pessoa", termina em /exec)
   token          mesma constante TOKEN do Code.gs
   BIBLIA_APP     Web App da planilha "Textos Bíblicos"
   ============================================================ */

import type { LinksSheetConfig } from 'core';

export const LINKS_SHEET_CONFIG: LinksSheetConfig = {
  sheetId: '',
  appsScriptUrl: '',
  token: '',
};

export const BIBLIA_APP = '';
