/* ============================================================
   APP CONFIG — o esqueleto do SPA

   As rotas trazem cada tela na hora em que ela é aberta
   (loadComponent), então nada de links/, biblia/ ou agenda/ pesa no
   carregamento inicial.

   Não há provider de planilha aqui de propósito: o endereço da planilha
   é informado pelo usuário na tela /config e fica no localStorage dele
   (core → SheetsStore). Assim o repositório pode ser publicado sem
   credencial nenhuma.

   Para um build que já nasça apontado para uma planilha — CI, teste,
   uma homepage só sua — o provider continua existindo, e vem de core
   justamente para não puxar as libs para o bundle inicial:

     import { providePlanilha } from 'core';
     providers: [
       …,
       providePlanilha({ sheetId: '…', appsScriptUrl: '…', token: '…' }),
     ]

   Isso é semente: o que estiver salvo em /config tem prioridade.
   ============================================================ */

import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
  ],
};
