/* ============================================================
   UI — ícones SVG em linha
   Os mesmos traços dos scripts originais, agora como componente:
   o tamanho vem do font-size do pai (1em), a cor vem do currentColor.
   ============================================================ */

import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type IconName =
  | 'search'
  | 'go'
  | 'book'
  | 'back'
  | 'open'
  | 'eye'
  | 'eye-off'
  | 'dice'
  | 'calendar'
  | 'gear';

@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      @switch (name()) {
        @case ('search') {
          <g stroke-width="2"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></g>
        }
        @case ('go') {
          <g stroke-width="2.4"><path d="M5 12h14M13 6l6 6-6 6" /></g>
        }
        @case ('book') {
          <g stroke-width="1.9">
            <path d="M12 6.4C10.6 5.1 8.6 4.5 6 4.5H3.6v12.9H6c2.6 0 4.6.6 6 1.9 1.4-1.3 3.4-1.9 6-1.9h2.4V4.5H18c-2.6 0-4.6.6-6 1.9Z" />
            <path d="M12 6.4v12.9" />
          </g>
        }
        @case ('back') {
          <g stroke-width="1.9"><path d="M19 12H5M11 6l-6 6 6 6" /></g>
        }
        @case ('open') {
          <g stroke-width="2.2"><path d="M7 17 17 7M8 7h9v9" /></g>
        }
        @case ('eye') {
          <g stroke-width="1.9">
            <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" />
            <circle cx="12" cy="12" r="2.6" />
          </g>
        }
        @case ('eye-off') {
          <g stroke-width="1.9">
            <path d="M4 4l16 16" />
            <path d="M9.6 5.9A9.6 9.6 0 0 1 12 5.5c6.4 0 10 6.5 10 6.5a19 19 0 0 1-3.3 4" />
            <path d="M6.3 7.9A18.6 18.6 0 0 0 2 12s3.6 6.5 10 6.5c1.3 0 2.5-.2 3.6-.6" />
            <path d="M9.5 10.4a2.6 2.6 0 0 0 3.6 3.7" />
          </g>
        }
        @case ('dice') {
          <g stroke-width="1.8">
            <rect x="3" y="3" width="18" height="18" rx="4" />
            <circle cx="8.5" cy="8.5" r="1" fill="currentColor" />
            <circle cx="15.5" cy="8.5" r="1" fill="currentColor" />
            <circle cx="12" cy="12" r="1" fill="currentColor" />
            <circle cx="8.5" cy="15.5" r="1" fill="currentColor" />
            <circle cx="15.5" cy="15.5" r="1" fill="currentColor" />
          </g>
        }
        @case ('calendar') {
          <g stroke-width="1.8">
            <rect x="3" y="5" width="18" height="16" rx="3" />
            <path d="M3 10h18M8 3v4M16 3v4" />
            <circle cx="12" cy="15" r="1.2" fill="currentColor" />
          </g>
        }
        @case ('gear') {
          <g stroke-width="1.8">
            <circle cx="12" cy="12" r="3.2" />
            <path d="M12 3v2.4M12 18.6V21M21 12h-2.4M5.4 12H3M18.4 5.6l-1.7 1.7M7.3 16.7l-1.7 1.7M18.4 18.4l-1.7-1.7M7.3 7.3 5.6 5.6" />
          </g>
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: none;
    }
    svg {
      width: 1em;
      height: 1em;
      display: block;
    }
  `,
})
export class IconComponent {
  readonly name = input.required<IconName>();
}
