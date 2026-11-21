/* ============================================================
   CONFIG PLANILHA — tela /config
   É aqui que se informa o endereço da planilha. Não existe mais arquivo
   de credencial no repositório: o que for digitado fica no localStorage
   deste navegador (chave homepage_planilha_v1) e é lido pelo SheetsStore,
   que o SheetsClient consulta a cada chamada.

   Uma planilha só serve as três abas — LINKS, HISTORICOLEITURA e
   AGENDAMENTOS — pelo mesmo App da Web, então são três campos e não mais
   um endereço por módulo.

   Por isso a tela é útil mesmo para quem publica o projeto: publicado
   vazio, cada pessoa aponta para a própria planilha e os seus dados
   nunca passam pelo código.
   ============================================================ */

import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  BackgroundComponent,
  IconComponent,
  SheetsStore,
  extrairSheetId,
  normalizarExecUrl,
  sondaPlanilha,
  type PlanilhaConfig,
  type SondaAbas,
} from 'core';

type Formulario = PlanilhaConfig;

/** Os três campos que têm um botão de ? — o painel abre só para o clicado. */
type Campo = keyof Formulario;

const VAZIO: Formulario = { sheetId: '', appsScriptUrl: '', token: '' };

/** Onde achar cada endereço. Texto de ajuda, não instrução de código. */
const AJUDA: Record<Campo, string> = {
  sheetId:
    'Abra a planilha no Google Sheets e copie o endereço da barra do navegador. Ela precisa ter as abas LINKS, HISTORICOLEITURA e AGENDAMENTOS. Colar inteiro tanto faz: só o trecho depois de /d/ é guardado.',
  appsScriptUrl:
    'No editor do Apps Script desta planilha: Implantar › Nova implantação › App da Web, executar como você e acesso para qualquer pessoa. Termina em /exec. Vazio = homepage que só lê.',
  token:
    'É a constante TOKEN na primeira linha do Code.gs. Sem ela, quem descobrir o seu /exec consegue escrever na sua planilha.',
};

@Component({
  selector: 'config-planilha',
  templateUrl: './config-planilha.html',
  styleUrl: './config-planilha.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, BackgroundComponent, IconComponent],
})
export class ConfigPlanilha {
  private readonly sheets = inject(SheetsStore);
  private readonly router = inject(Router);

  /** Cópia editável — o formulário só toca o SheetsStore quando se salva. */
  readonly f = signal<Formulario>(this.sheets.formulario());
  readonly tokenVisivel = signal(false);
  readonly salvo = signal('');
  readonly erro = signal('');
  readonly sondando = signal(false);
  readonly sonda = signal<SondaAbas | null>(null);
  /** Qual campo está com o texto de ajuda aberto; '' = nenhum. */
  readonly ajuda = signal<Campo | ''>('');

  readonly ajudaTexto = computed(() => {
    const c = this.ajuda();
    return c ? AJUDA[c] : '';
  });

  mostraAjuda(campo: Campo): void {
    this.ajuda.set(this.ajuda() === campo ? '' : campo);
  }

  readonly origem = this.sheets.origem;
  /** O ponto verde do rodapé: já há planilha apontada? */
  readonly sheetsOk = this.sheets.configurado;

  readonly podeSalvar = computed(() => {
    const v = this.f();
    return !!(v.sheetId.trim() || v.appsScriptUrl.trim());
  });

  readonly rotuloOrigem = computed(() => {
    switch (this.origem()) {
      case 'navegador':
        return 'Guardado neste navegador';
      case 'semente':
        return 'Vindo da semente do build (providers)';
      default:
        return 'Nada configurado ainda';
    }
  });

  campo(chave: keyof Formulario, valor: string): void {
    this.f.update((o) => ({ ...o, [chave]: valor }));
    this.salvo.set('');
    this.erro.set('');
    this.sonda.set(null);
  }

  async testar(): Promise<void> {
    if (this.sondando()) return;
    this.sondando.set(true);
    this.erro.set('');
    this.sonda.set(null);
    try {
      this.sonda.set(await sondaPlanilha(this.normalizado()));
    } catch (e) {
      this.erro.set(e instanceof Error ? e.message : String(e));
    } finally {
      this.sondando.set(false);
    }
  }

  salvar(): void {
    if (!this.podeSalvar()) {
      this.erro.set('Preencha o ID da planilha ou o endereço do Apps Script.');
      return;
    }
    this.sheets.salvar(this.normalizado());
    this.f.set(this.sheets.formulario());
    this.salvo.set('Pronto — salvo neste navegador. As telas já usam esses valores.');
  }

  limpar(): void {
    this.sheets.limpar();
    this.f.set({ ...VAZIO });
    this.sonda.set(null);
    this.salvo.set('Configuração apagada deste navegador.');
  }

  voltar(): void {
    void this.router.navigate(['/']);
  }

  /** O que o SheetsStore vai guardar: ID extraído do endereço, URL sem ruído. */
  private normalizado(): Formulario {
    const v = this.f();
    const atual = this.sheets.formulario();
    const sheetId = v.sheetId.trim();
    const exec = normalizarExecUrl(v.appsScriptUrl);
    return {
      // campo em branco não apaga o que já estava valendo
      sheetId: sheetId ? extrairSheetId(sheetId) : atual.sheetId,
      appsScriptUrl: exec || atual.appsScriptUrl,
      token: v.token.trim(),
    };
  }
}
