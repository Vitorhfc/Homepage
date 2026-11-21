/* ============================================================
   CONFIG PLANILHA — tela /config
   É aqui que se informa o endereço das planilhas. Não existe mais
   arquivo de credencial no repositório: o que for digitado fica no
   localStorage deste navegador (chave homepage_planilha_v1) e é lido
   pelo SheetsStore, que LinksApi e BibliaApi consultam a cada chamada.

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
  type LinksSheetConfig,
} from 'core';

type Formulario = LinksSheetConfig & { biblia: string };

const VAZIO: Formulario = { sheetId: '', appsScriptUrl: '', token: '', biblia: '' };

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
  readonly sonda = signal<{ links: string; biblia: string } | null>(null);

  readonly origem = this.sheets.origem;
  /** O ponto verde do rodapé: já há planilha apontada? */
  readonly sheetsOk = this.sheets.configurado;

  readonly podeSalvar = computed(() => {
    const v = this.f();
    return !!(v.sheetId.trim() || v.appsScriptUrl.trim() || v.biblia.trim());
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
      this.sonda.set(await sondaPlanilha(this.normalizado(), this.f().biblia.trim()));
    } catch (e) {
      this.erro.set(e instanceof Error ? e.message : String(e));
    } finally {
      this.sondando.set(false);
    }
  }

  salvar(): void {
    if (!this.podeSalvar()) {
      this.erro.set('Preencha pelo menos o ID da planilha ou uma das URLs.');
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

  /** O que o SheetsStore vai guardar: ID extraído do endereço, URLs sem ruído. */
  private normalizado(): Formulario {
    const v = this.f();
    const atual = this.sheets.formulario();
    const sheetId = v.sheetId.trim();
    const exec = normalizarExecUrl(v.appsScriptUrl);
    const biblia = normalizarExecUrl(v.biblia);
    return {
      // campo em branco não apaga o que já estava valendo
      sheetId: sheetId ? extrairSheetId(sheetId) : atual.sheetId,
      appsScriptUrl: exec || atual.appsScriptUrl,
      token: v.token.trim(),
      biblia: biblia || atual.biblia,
    };
  }
}
