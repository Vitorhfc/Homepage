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
  | 'gear'
  | 'edit'
  | 'refresh'
  | 'plus'
  | 'minus'
  | 'sort'
  | 'palette'
  | 'help'
  | 'alert';

@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      @switch (name()) {
        @case ('search') {
          <g stroke-width="2">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </g>
        }
        @case ('go') {
          <g stroke-width="2.4"><path d="M5 12h14M13 6l6 6-6 6" /></g>
        }
        @case ('book') {
          <g stroke-width="1.9">
            <path
              d="M12 6.4C10.6 5.1 8.6 4.5 6 4.5H3.6v12.9H6c2.6 0 4.6.6 6 1.9 1.4-1.3 3.4-1.9 6-1.9h2.4V4.5H18c-2.6 0-4.6.6-6 1.9Z"
            />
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
            <path
              d="M12 3v2.4M12 18.6V21M21 12h-2.4M5.4 12H3M18.4 5.6l-1.7 1.7M7.3 16.7l-1.7 1.7M18.4 18.4l-1.7-1.7M7.3 7.3 5.6 5.6"
            />
          </g>
        }
        @case ('edit') {
          <g stroke-width="1.8">
            <path d="M4 20h4.2L19 9.2a2.2 2.2 0 0 0-3.1-3.1L5 16.9V20Z" />
            <path d="M14.5 7.5 17.6 10.6" />
          </g>
        }
        @case ('refresh') {
          <g stroke-width="1.9">
            <path d="M20 11.5a8 8 0 1 1-2.4-5.7" />
            <path d="M20 4v4.6h-4.6" />
          </g>
        }
        @case ('plus') {
          <g stroke-width="2.1"><path d="M12 5.5v13M5.5 12h13" /></g>
        }
        @case ('minus') {
          <g stroke-width="2.1"><path d="M5.5 12h13" /></g>
        }
        @case ('sort') {
          <g stroke-width="1.9">
            <path d="M4 7h11M4 12h7.5M4 17h4.5" />
            <path d="M18 5.5v13M18 18.5l-2.8-2.8M18 18.5l2.8-2.8" />
          </g>
        }
        @case ('palette') {
          <g stroke-width="1.8">
            <path
              d="M12 3.4a8.6 8.6 0 0 0 0 17.2c1.5 0 2-.9 2-1.8 0-1.5-1.4-1.6-1.4-2.9 0-1 .8-1.7 1.8-1.7h1.6a4.6 4.6 0 0 0 4.6-4.6c0-3.6-3.6-6.2-8.6-6.2Z"
            />
            <circle cx="8.1" cy="11.4" r="1.05" fill="currentColor" stroke="none" />
            <circle cx="11.4" cy="7.9" r="1.05" fill="currentColor" stroke="none" />
            <circle cx="15.6" cy="8.9" r="1.05" fill="currentColor" stroke="none" />
          </g>
        }
        @case ('help') {
          <g stroke-width="2">
            <path d="M9.2 9.1a2.9 2.9 0 0 1 5.6 1.1c0 1.9-2.7 2.3-2.7 4.2" />
            <circle cx="12.1" cy="17.5" r="1.05" fill="currentColor" stroke="none" />
          </g>
        }
        @case ('alert') {
          <g stroke-width="1.8">
            <path d="M12 4.4 2.8 19.6h18.4L12 4.4Z" />
            <path d="M12 10v4.3" />
            <circle cx="12" cy="16.9" r="1" fill="currentColor" stroke="none" />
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
