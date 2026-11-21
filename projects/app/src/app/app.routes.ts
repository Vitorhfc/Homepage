/* ============================================================
   ROTAS — as seis telas do projeto original, agora em um SPA
   index.html          → /
   edicao_links.html   → /editar/links
   edicao_grupo.html   → /editar/grupos
   biblia/index.html   → /biblia
   biblia/progresso    → /biblia/progresso
   biblia/tabela       → /biblia/tabela

   Cada tela chega pela public-api da sua lib: o shell não conhece
   arquivo nenhum de dentro de links/ nem de biblia/.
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
  { path: '**', redirectTo: '' },
];
