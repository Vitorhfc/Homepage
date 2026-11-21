/* ============================================================
   BIBLIA SHELL — o invólucro das três telas de leitura
   Fundo dourado, botão de voltar e a pílula de navegação. O roteador
   desenha a tela do meio (Hoje · Progresso · Tabela).

   Os estilos compartilhados das três telas moram aqui, com
   encapsulamento None e tudo prefixado por `.biblia-view`: carrega
   uma vez só e não vaza para as telas de links.
   Portado de biblia/css/css_biblia.css.
   ============================================================ */

import { ChangeDetectionStrategy, Component, inject, ViewEncapsulation } from '@angular/core';
import { BackgroundComponent, IconComponent } from 'core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { BibliaStore } from '../biblia-store';

@Component({
  selector: 'biblia-shell',
  templateUrl: './biblia-shell.html',
  styleUrl: './biblia-shell.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, BackgroundComponent, IconComponent],
})
export class BibliaShell {
  /** Só para saber se há planilha apontada — quem carrega as linhas são as telas. */
  readonly store = inject(BibliaStore);
}
