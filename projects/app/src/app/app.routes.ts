/* ============================================================
   ROTAS — as seis telas do projeto original, agora em um SPA
   index.html          → /
   edicao_links.html   → /editar/links
   edicao_grupo.html   → /editar/grupos
   biblia/index.html   → /biblia
   biblia/progresso    → /biblia/progresso
   biblia/tabela       → /biblia/tabela

   A sétima, /config, não existia antes: é onde o usuário informa os
   endereços das planilhas, para o projeto poder ser publicado sem
   credencial no código. Ela é a única tela do próprio app — as outras
   seis chegam pela public-api das libs.

   O import é relativo (./config-planilha), não de uma lib: o shell
   continua sem conhecer arquivo nenhum de dentro de links/ nem biblia/.
   ============================================================ */

import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Início',
    loadComponent: () => import('links').then((m) => m.LinksDashboard),
  },
  {
    path: 'editar/links',
    title: 'Editar links',
    loadComponent: () => import('links').then((m) => m.LinksEdit),
  },
  {
    path: 'editar/grupos',
    title: 'Editar grupos',
    loadComponent: () => import('links').then((m) => m.GroupsEdit),
  },
  {
    path: 'biblia',
    title: 'Leitura de hoje',
    loadComponent: () => import('biblia').then((m) => m.BibliaShell),
    children: [
      { path: '', loadComponent: () => import('biblia').then((m) => m.BibliaHoje) },
      {
        path: 'progresso',
        title: 'Progresso',
        loadComponent: () => import('biblia').then((m) => m.BibliaProgresso),
      },
      {
        path: 'tabela',
        title: 'Tabela de leitura',
        loadComponent: () => import('biblia').then((m) => m.BibliaTabela),
      },
    ],
  },
  {
    path: 'config',
    title: 'Configuração',
    loadComponent: () => import('./config-planilha').then((m) => m.ConfigPlanilha),
  },
  { path: '**', redirectTo: '' },
];
