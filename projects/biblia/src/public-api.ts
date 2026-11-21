/* ============================================================
   Public API Surface of biblia — o único acesso permitido ao módulo.

   O app importa 'biblia'. As paths do tsconfig apontam para
   ./dist/biblia, gerado pelo ng-packagr a partir deste arquivo: o
   transporte (biblia-api.ts) e os arquivos internos dos componentes
   não existem lá, então importá-los por dentro não compila.

   O transporte não é mais exportado daqui (biblia-api.ts) nem o nome da
   aba: quem usa o módulo passa pelo BibliaStore, e o que é de todas as
   telas — endereço da planilha, token e o Apps Script — vem de core.
   ============================================================ */

export * from './lib/model';
export * from './lib/biblia-store';
export * from './lib/components/biblia-shell';
export * from './lib/components/biblia-hoje';
export * from './lib/components/biblia-progresso';
export * from './lib/components/biblia-tabela';
