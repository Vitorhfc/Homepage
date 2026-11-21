# Homepage — workspace Angular

Porta do projeto `E:/Projeto/Homepage` (HTML/CSS/JS puro) para um workspace Angular 21 com
uma lib por módulo. O `Homepage` original continua intacto; esta pasta é independente.

## Como rodar

```bash
npm install
npm start          # build:libs + ng serve app  →  http://localhost:4200
npm run build      # build:libs + ng build app  →  dist/app/browser
```

Não precisa configurar nada para o projeto compilar e rodar: as planilhas são informadas na
tela **`/config`**, por quem vai usar a homepage. Ver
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

## Publicação

O host precisa publicar **`dist/app/browser`** — o `/browser` no meio é parte do layout do
`@angular/build:application`, não um passo extra. Errar essa pasta é o que faz o plugin
`@netlify/angular-runtime` falhar com *"Publish directory is configured incorrectly"*. Está em
[netlify.toml](netlify.toml), junto do rewrite `/* → /index.html` que as rotas do roteador
precisam (sem ele, `/biblia` abre mas dá 404 ao recarregar).

O `.toml` só vale depois de **commitado e empurrado**: ele é lido do repositório, não da sua
máquina, e a prioridade dele é sobre o painel — um valor salvo na interface continua aparecendo
lá e é fácil confundir os dois.

## Mapa dos módulos

```
projects/
  core/     util (texto, cor), LocalCache, startAutoRefresh, prefSignal, <app-bg>, <app-icon>,
            SheetsStore (a planilha configurável) + SheetsClient (o único que fala com o script)
  links/    aba LINKS + as 3 telas: dashboard, edição de links, edição de grupos
  biblia/   aba HISTORICOLEITURA + as 3 telas: Hoje, Progresso, Tabela
  app/      shell: rotas, <router-outlet>, styles.scss com os tokens globais,
            e a tela /config
```

| Rota | Tela | Arquivo original | De onde vem |
| --- | --- | --- | --- |
| `/` | painel com busca, filtros, A–Z, tamanho | `index.html` | lib `links` |
| `/editar/links` | CRUD de links | `edicao_links.html` | lib `links` |
| `/editar/grupos` | cor por grupo | `edicao_grupo.html` | lib `links` |
| `/biblia` | leitura de hoje | `biblia/index.html` | lib `biblia` |
| `/biblia/progresso` | progresso por marcador/livro | `biblia/progresso.html` | lib `biblia` |
| `/biblia/tabela` | tabela editável | `biblia/tabela.html` | lib `biblia` |
| `/config` | endereço da planilha | — (nova) | `app` |

Todas as rotas usam `loadComponent`, então `links` e `biblia` só baixam quando a tela é
aberta. No build de produção: **247.30 kB** inicial (67.80 kB comprimido) e, em chunks lazy,
38.06 kB de `links`, 50.32 kB de `biblia` e 8.41 kB da própria `/config`. O inicial é o mesmo
de antes porque nada no shell importa lib de tela — nem para ler a configuração.

## Isolamento imposto pelo compilador

`app` e as libs só se enxergam pelas `public-api.ts`, porque as paths apontam para o `dist/`
gerado por elas. Não é regra de estilo: um import por dentro quebra o build. Foi verificado
com uma sonda temporária em `projects/app/src/app/`:

```ts
import { LinksApi } from 'links';                  // TS2305: has no exported member 'LinksApi'
import { BibliaApi } from 'biblia';                // TS2305: has no exported member 'BibliaApi'
import { toHex } from 'core/src/lib/util/color';   // TS2307: Cannot find module
import { SheetsStore } from 'biblia';              // TS2305: has no exported member 'SheetsStore'
```

Os quatro erros apareceram, o build parou, e a sonda foi apagada em seguida. O terceiro prova
o caminho curto — nada de `lib/` por dentro; o quarto prova o inverso: `SheetsStore` mora em
`core` e nenhuma lib de tela reexporta o que não é dela. É por isso que
`LinksApi` e `BibliaApi` ficam fora das public-apis de propósito — quem usa o módulo passa
pelo store, que é quem mantém cache e aviso de sincronização.

## Onde ficam a planilha e o token

**Nenhum valor real de planilha existe no repositório — nem fora dele, em arquivo.** O token
do Apps Script junto com a URL `/exec` deixa qualquer pessoa escrever na sua planilha, então
nada disso é código: é dado do usuário, informado na tela **`/config`** e guardado no
`localStorage` daquele navegador, na chave `homepage_planilha_v1`.

É por isso que dá para publicar este projeto sem medo: clonado, ele compila, roda e abre com
a tela vazia dizendo "nenhuma planilha configurada". Quem usa digita os próprios endereços e
os dados continuam sendo só daquela pessoa.

| Camada | Onde |
| --- | --- |
| Tela onde se informa | `/config` → [projects/app/src/app/config-planilha.ts](projects/app/src/app/config-planilha.ts) |
| Guarda e lê | `localStorage`, chave `homepage_planilha_v1` |
| Fonte da verdade em memória | `SheetsStore` em [projects/core/src/lib/config/sheets.ts](projects/core/src/lib/config/sheets.ts) |
| Quem fala com o script | `SheetsClient` em [projects/core/src/lib/config/sheets-client.ts](projects/core/src/lib/config/sheets-client.ts) — um só caminho para as três abas |
| Quem consome | `LinksApi` e `BibliaApi` só dizem **qual aba** usar; tudo lê o sinal a cada chamada, então salvar em `/config` vale na hora, sem recarregar |

Ordem de resolução: **localStorage → semente dos providers → vazio**. A semente existe para
CI, teste e para um build que já nasça apontado para uma planilha; para isso, o provider fica
em `core` (não em `links`/`biblia`) exatamente pela razão de sempre — um import
estático de uma lib de tela em `app.config.ts` puxaria a lib inteira para o bundle inicial, e
as rotas `loadComponent` virariam 300 bytes de nada. Foi o que aconteceu uma vez, com o
initial pulando para 335.84 kB; o histórico disso está no comentário do próprio arquivo.

```ts
import { providePlanilha } from 'core';

providers: [
  provideBrowserGlobalErrorListeners(),
  provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
  providePlanilha({ sheetId: '…', appsScriptUrl: '…', token: '…' }),
]
```

Detalhes da tela: colar o endereço inteiro da planilha basta (só o trecho depois de `/d/` é
guardado); **Testar conexão** faz uma leitura real das três abas e responde "N linhas" ou o
motivo da falha em cada uma, para ninguém salvar às cegas; o token tem botão de olho; **Apagar
deste navegador** limpa a configuração e volta ao estado publicado.

Quem configurou a versão anterior (uma planilha de links e outra de leitura) não precisa fazer
nada: o endereço de escrita antigo é lido como o novo valor único na primeira abertura.

## O contrato da planilha

Uma planilha, três abas, um App da Web. O que muda de aba para aba é só o parâmetro `aba`; o
restante do pedido é igual para todas.

| Aba | Colunas |
| --- | --- |
| `LINKS` | Nome · Link · Cor · Icone · Data_Adicao · Categoria · Descricao · **Pagina** |
| `HISTORICOLEITURA` | Nome · Capitulos · Marcador_vermelho · Marcador_azul · Lidos · **Data_Leitura** |
| `AGENDAMENTOS` | Agendamentos · Data · Horario · Status · Flg_Recorrente · Categoria |

- `Pagina` guarda **nomes inteiros** separados por ponto e vírgula (`Início;Estudos`) — um link
  pode estar em mais de uma página, e uma página não precisa ser cadastrada em lugar nenhum:
  ela existe porque algum link a cita.
- `Data_Leitura` é o histórico de leituras completas do texto: uma data por volta. O número de
  vezes lido **é** o tamanho da lista.
- Toda linha vem com `_row`; é o número da linha na grade e é o que `update` e `delete` pedem.
- Ler é GET com `?token=&aba=&action=list`; escrever é POST com corpo JSON e
  `Content-Type: text/plain`, que é "pedido simples" e pula o preflight — o Apps Script não
  responde ao `OPTIONS`. O `/exec` devolve 302 para o `googleusercontent` e o `fetch` segue
  sozinho.
- Escrita pede `list: true`: a resposta já volta com as linhas novas e a tela repinta sem um
  segundo pedido.

Um detalhe que não é capricho: o `Data_Leitura` é gravado como texto **`dd/mm/aaaa`**. O script
trata a coluna como data e converte tudo que começa com `aaaa-mm-dd` em uma célula de data só,
o que jogaria fora o resto da lista. Por isso também marcar/desmarcar como lido é um `update`
nosso (anexa ou remove a última data) e não a ação `marcar` do script, que sobrescreve a célula
inteira e deixaria qualquer livro preso em "1 vez".

Uma ressalva honesta: `localStorage` é legível por qualquer pessoa com acesso ao navegador e
por qualquer script rodando na mesma origem. Isso é estritamente melhor do que publicar o
token no repositório, mas não é cofre — se a homepage for servida de uma origem onde você
também roda código de terceiros, o token fica exposto do mesmo jeito. Para um uso pessoal,
resolve.

## Cache e renovação automática

`core` traz o mecanismo usado pelos dois módulos (`LocalCache` + `startAutoRefresh`):

- a tela abre com o que está no `localStorage` (`links_cache_v3`, `biblia_cache_v2`) e renova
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
