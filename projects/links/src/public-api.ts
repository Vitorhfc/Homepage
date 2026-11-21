/* ============================================================
   Public API Surface of links — o único acesso permitido ao módulo.

   O app (e qualquer outra lib) importa 'links'. As paths do tsconfig
   apontam para ./dist/links, gerado pelo ng-packagr a partir deste
   arquivo: links-api.ts e os arquivos internos dos componentes não
   existem lá, então um import direto a eles não compila.

   LinksApi fica de fora de propósito: quem usa o módulo passa pelo
   LinksStore, que é quem mantém o cache e o aviso de sincronização.
   ============================================================ */

export * from './lib/config';
export * from './lib/model';
export * from './lib/links-store';
export * from './lib/components/links-dashboard';
export * from './lib/components/links-edit';
export * from './lib/components/groups-edit';
