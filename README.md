# Homepage — workspace Angular

Porta do projeto `E:/Projeto/Homepage` (HTML/CSS/JS puro) para um workspace Angular 21 com
uma lib por módulo. O `Homepage` original continua intacto; esta pasta é independente.

## Como rodar

```bash
npm install
cp projects/app/src/environments/secrets.example.ts projects/app/src/environments/secrets.ts
npm start          # build:libs + ng serve app  →  http://localhost:4200
npm run build      # build:libs + ng build app  →  dist/app
```

Sem o `secrets.ts` preenchido o build não passa — ver
[Onde ficam a planilha e o token](#onde-ficam-a-planilha-e-o-token).

`npm start` e `npm run build` **sempre** chamam `build:libs` antes
(`ng build core && ng build links && ng build biblia`). Não é frescura: as paths do
`tsconfig.json` apontam para `./dist/core`, `./dist/links` e `./dist/biblia`, então sem os
`dist/` gerados pelo ng-packagr nada resolve. Se você editar o código-fonte de uma lib, rode
`npm run build:libs` de novo — o `ng serve` observa apenas `projects/app`.

Um detalhe que pega: o `ng serve` resolve `core`/`links`/`biblia` pelos `dist/` e guarda o
resultado no cache do Vite. Se você rodar `npm run build` (ou `build:libs`) **com o servidor
ligado**, os arquivos trocam de hash e a página passa a mostrar
`Failed to resolve import "core"`. Não é erro de código — reinicie o `ng serve` (ou apague
`.angular/cache`) e volta.

## Mapa dos módulos

```
projects/
  core/     util (texto, cor), LocalCache, startAutoRefresh, prefSignal, <app-bg>, <app-icon>
  links/    planilha de links + as 3 telas: dashboard, edição de links, edição de grupos
  biblia/   planilha "Textos Bíblicos" + as 3 telas: Hoje, Progresso, Tabela
  app/      shell: rotas, <router-outlet>, styles.scss com os tokens globais
```

| Rota | Tela | Arquivo original | Lib |
| --- | --- | --- | --- |
| `/` | painel com busca, filtros, A–Z, tamanho | `index.html` | `links` |
| `/editar/links` | CRUD de links | `edicao_links.html` | `links` |
| `/editar/grupos` | cor por grupo | `edicao_grupo.html` | `links` |
| `/biblia` | leitura de hoje | `biblia/index.html` | `biblia` |
| `/biblia/progresso` | progresso por marcador/livro | `biblia/progresso.html` | `biblia` |
| `/biblia/tabela` | tabela editável | `biblia/tabela.html` | `biblia` |

Todas as rotas usam `loadComponent`, então `links` e `biblia` só baixam quando a tela é
aberta. No build de produção: **254.69 kB** inicial (70.38 kB comprimido), com 35.08 kB de
`links` e 46.22 kB de `biblia` em chunks lazy. Os ~7,7 kB a mais no inicial são `core`, que
o [app.config.ts](projects/app/src/app/app.config.ts) importa de forma estática para apontar
as planilhas.

## Isolamento imposto pelo compilador

`app` e as libs só se enxergam pelas `public-api.ts`, porque as paths apontam para o `dist/`
gerado por elas. Não é regra de estilo: um import por dentro quebra o build. Foi verificado
com uma sonda temporária em `projects/app/src/app/`:

```ts
import { LinksApi } from 'links';                  // TS2305: has no exported member 'LinksApi'
import { BibliaApi } from 'biblia';                // TS2305: has no exported member 'BibliaApi'
import { toHex } from 'core/src/lib/util/color';   // TS2307: Cannot find module
```

Os três erros apareceram, o build parou, e a sonda foi apagada em seguida. É por isso que
`LinksApi` e `BibliaApi` ficam fora das public-apis de propósito — quem usa o módulo passa
pelo store, que é quem mantém cache e aviso de sincronização.

## Onde ficam a planilha e o token

**Nenhum valor real de planilha entra no repositório.** O token do Apps Script junto com a
URL `/exec` deixa qualquer pessoa escrever na sua planilha, então ele mora fora do git:

```bash
cp projects/app/src/environments/secrets.example.ts projects/app/src/environments/secrets.ts
# e preencha sheetId, appsScriptUrl, token e BIBLIA_APP
```

| Camada | Arquivo | Vai para o git? |
| --- | --- | --- |
| Valores reais | `projects/app/src/environments/secrets.ts` | **não** (`.gitignore`) |
| Modelo com placeholders | `projects/app/src/environments/secrets.example.ts` | sim |
| Ligação app → libs | `projects/app/src/app/app.config.ts` | sim |
| Contrato (`LinksSheetConfig`, `LINKS_SHEET`, `BIBLIA_URL`, `provideLinksSheet`, `provideBibliaSheet`, `NO_SECRETS`) | `projects/core/src/lib/config/sheets.ts` | sim |

Sem `secrets.ts` o build quebra com `Cannot find module './environments/secrets'` — é
proposital, para ninguém publicar o token por engano. Com o arquivo presente mas os campos
vazios, as telas mostram `NO_SECRETS` em vez de chamar uma URL pela metade, e sem
`appsScriptUrl` as telas de edição ficam bloqueadas em somente-leitura enquanto a leitura
pela gviz continua funcionando.

Os providers entram assim:

```ts
import { provideBibliaSheet, provideLinksSheet } from 'core';
import { BIBLIA_APP, LINKS_SHEET_CONFIG } from '../environments/secrets';

providers: [
  provideBrowserGlobalErrorListeners(),
  provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
  provideLinksSheet(LINKS_SHEET_CONFIG),
  provideBibliaSheet(BIBLIA_APP),
]
```

**Por que os tokens estão em `core` e não em `links`/`biblia`.** `app.config.ts` roda antes
do router, então um import estático de `links` ali puxa a lib inteira para o bundle inicial e
as rotas `loadComponent` viram 300 bytes de nada. Foi exatamente o que aconteceu quando os
providers ainda viviam nas libs: o initial pulou para 335.84 kB. Como "qual planilha usar" é
contrato compartilhado e não detalhe de tela, os tokens foram movidos para
`core/lib/config/sheets.ts` — o app importa só `core` (alguns kB), e `links`/`biblia`
continuam lazy.

## Cache e renovação automática

`core` traz o mecanismo usado pelos dois módulos (`LocalCache` + `startAutoRefresh`):

- a tela abre com o que está no `localStorage` (`links_cache_v2`, `biblia_cache_v1`) e renova
  em segundo plano — nunca há tela vazia nem botão "buscar" obrigatório;
- renova a cada **90 s** com a aba visível, ao voltar para a aba se o cache tiver mais de
  **30 s**, e no evento `online`;
- se a rede falhar depois de já haver registros na tela, aparece
  `Sem conexão com a planilha — mostrando o último registro salvo.` em vez de esvaziar tudo.

Cada tela tem um `mayRefresh()` para não pisar em trabalho não salvo: o dashboard renova
livremente; edição de links pausa enquanto há uma linha em edição, campos digitados ou o
foco dentro do formulário; edição de grupos pausa enquanto grava ou com o foco na lista; a
tabela da bíblia pausa enquanto houver linha `dirty` ou foco na tabela. Preferências
(`links_sort`, `links_filtros`, `links_size`) também ficam no `localStorage` via `prefSignal`.

## Fundo

Um único motor (`<app-bg>` + `styles/_background.scss`) com os dois visuais feitos só por
custom properties: a homepage usa o tom azulado dos tokens globais, e `biblia-shell.scss`
redefine as variáveis para o tom dourado. Grade em perspectiva, orbes e granulação são os
mesmos elementos nos dois; `prefers-reduced-motion` desliga as animações.

## Angular 21 sem zone.js

A aplicação é **zoneless** (`provideBrowserGlobalErrorListeners`, nenhum polyfill de zone).
Ou seja: mutação em campo de classe depois de um `await` não redesenha nada. Todo estado
tocado por assíncrono é signal (`signal`/`computed`), com uma exceção consciente — a tabela
da bíblia, que precisa de linhas mutáveis e usa `effect` + `cdr.markForCheck()`.
