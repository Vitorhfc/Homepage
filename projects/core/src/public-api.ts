/* ============================================================
   Public API Surface of core — o único acesso permitido ao núcleo.

   Quem consome o módulo (links, biblia, app) importa 'core'.
   As paths do tsconfig apontam para ./dist/core, gerado pelo
   ng-packagr a partir deste arquivo: os arquivos internos não
   existem lá, então `import ... from 'core/src/lib/...'` não
   resolve na compilação.
   ============================================================ */

export * from './lib/config/sheets';
export * from './lib/config/sheets-client';
export * from './lib/util/text';
export * from './lib/util/color';
export * from './lib/cache/local-cache';
export * from './lib/sync/auto-refresh';
export * from './lib/state/pref-signal';
export * from './lib/ui/background';
export * from './lib/ui/icon';
