/* ============================================================
   UI — fundo das telas
   A mesma camada de fundo em todas as telas: luzes radiais, orbes
   desfocados, grade em perspectiva e grão.

   O componente entrega só o markup; quem desenha é o CSS. Os tokens
   padrão (azul da homepage) ficam em styles.scss, e cada módulo pode
   re-vesti-lo trocando variáveis — é o que a biblia faz com o dourado
   dela dentro de `.biblia-view`.
   ============================================================ */

import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-bg',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bg">
      <div class="orb o1"></div>
      <div class="orb o2"></div>
      <div class="orb o3"></div>
      <div class="mesh"></div>
      <div class="grain"></div>
    </div>
  `,
  styles: `
    :host {
      display: contents;
    }
  `,
})
export class BackgroundComponent {}
