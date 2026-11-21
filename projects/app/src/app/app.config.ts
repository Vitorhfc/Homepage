/* ============================================================
   APP CONFIG — o esqueleto do SPA

   As rotas trazem cada tela na hora em que ela é aberta
   (loadComponent), então nada de links/ nem de biblia/ pesa no
   carregamento inicial.

   É aqui que o app aponta as planilhas, e só aqui: os valores vêm de
   environments/secrets.ts (fora do repositório), e os tokens +
   providers ficam em core justamente para que este arquivo não precise
   importar nenhuma lib de tela. Importar `provideLinksSheet` de 'links'
   aqui puxaria a lib inteira para o bundle inicial — foi o que aconteceu
   uma vez, e o initial passou de 246 kB para 335 kB com as rotas lazy
   virando 300 bytes de nada.
   ============================================================ */

import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideBibliaSheet, provideLinksSheet } from 'core';

import { BIBLIA_APP, LINKS_SHEET_CONFIG } from '../environments/secrets';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    provideLinksSheet(LINKS_SHEET_CONFIG),
    provideBibliaSheet(BIBLIA_APP),
  ],
};
