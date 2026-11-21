/* ============================================================
   Public API Surface of biblia — o único acesso permitido ao módulo.

   O app importa 'biblia'. As paths do tsconfig apontam para
   ./dist/biblia, gerado pelo ng-packagr a partir deste arquivo: o
   transporte (biblia-api.ts) e os arquivos internos dos componentes
   não existem lá, então importá-los por dentro não compila.

   A URL da planilha não é mais exportada daqui: ela é contrato
   compartilhado e vem de core (BIBLIA_URL / provideBibliaSheet).
   ============================================================ */

export * from './lib/model';
export * from './lib/biblia-store';
export * from './lib/components/biblia-shell';
export * from './lib/components/biblia-hoje';
export * from './lib/components/biblia-progresso';
export * from './lib/components/biblia-tabela';
