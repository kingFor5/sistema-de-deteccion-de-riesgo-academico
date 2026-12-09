import { ChangeDetectorRef, Component, ElementRef, EventEmitter, HostListener, NgZone, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { environment } from '../../../environments/environment';

const ANCHO_WIDGET = 304;
const ALTO_WIDGET = 78;

let promesaScript: Promise<void> | null = null;

const cargarScriptRecaptcha = (): Promise<void> => {
  if (promesaScript) return promesaScript;

  promesaScript = new Promise<void>((resolve, reject) => {
    const w = window as any;

    if (w.grecaptcha?.render) {
      resolve();
      return;
    }

    w.__recaptchaListo = () => resolve();

    const script = document.createElement('script');
    script.src = 'https://www.google.com/recaptcha/api.js?onload=__recaptchaListo&render=explicit&hl=es';
    script.async = true;
    script.defer = true;
    script.onerror = () => {
      promesaScript = null;
      reject(new Error('No se pudo cargar reCAPTCHA'));
    };
    document.head.appendChild(script);
  });

  return promesaScript;
};

@Component({
  selector: 'app-recaptcha',
  standalone: true,
  template: `
    <div class="recaptcha__caja" [style.width.px]="ancho" [style.height.px]="alto">
      <div #contenedor class="recaptcha__widget" [style.transform]="'scale(' + escala + ')'"></div>
    </div>

    @if (errorCarga) {
      <div class="recaptcha__error">
        <span>No se pudo cargar la verificación de seguridad. Revisa tu conexión a internet.</span>
        <button type="button" (click)="reintentarCarga()">Reintentar</button>
      </div>
    }
  `,
  styles: [`
    :host {
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .recaptcha__caja {
      position: relative;
    }

    .recaptcha__widget {
      width: 304px;
      height: 78px;
      transform-origin: top left;
    }

    .recaptcha__error {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      text-align: center;
      font-size: 0.8em;
      color: var(--risk-alto-texto, #C5221F);
    }

    .recaptcha__error button {
      border: 1.5px solid var(--app-navy, #0B132B);
      background: #fff;
      color: var(--app-navy, #0B132B);
      border-radius: 8px;
      padding: 6px 14px;
      font-weight: 600;
      cursor: pointer;
    }
  `]
})
export class RecaptchaComponent implements OnInit, OnDestroy {

  @ViewChild('contenedor', { static: true }) contenedor!: ElementRef<HTMLDivElement>;

  @Output() tokenCambio = new EventEmitter<string | null>();

  errorCarga = false;

  escala = 1;
  ancho = ANCHO_WIDGET;
  alto = ALTO_WIDGET;

  private widgetId: number | null = null;

  constructor(
    private zone: NgZone,
    private host: ElementRef<HTMLElement>,
    private cdr: ChangeDetectorRef
  ) { }

  @HostListener('window:resize')
  ajustarEscala() {
    const disponible = this.host.nativeElement.clientWidth || window.innerWidth;
    const escala = Math.min(1, Math.max(0.5, (disponible - 2) / ANCHO_WIDGET));

    this.escala = Number(escala.toFixed(3));
    this.ancho = Math.round(ANCHO_WIDGET * this.escala);
    this.alto = Math.round(ALTO_WIDGET * this.escala);
    this.cdr.markForCheck();
  }

  ngOnInit() {
    this.ajustarEscala();
    this.iniciar();
  }

  private async iniciar() {
    this.errorCarga = false;

    try {
      await cargarScriptRecaptcha();
      this.renderizar();
    } catch (err) {
      console.error(err);
      this.errorCarga = true;
    }
  }

  reintentarCarga() {
    this.iniciar();
  }

  private renderizar() {
    const grecaptcha = (window as any).grecaptcha;
    if (!grecaptcha?.render || this.widgetId !== null) return;

    this.ajustarEscala();

    this.widgetId = grecaptcha.render(this.contenedor.nativeElement, {
      sitekey: environment.recaptchaSiteKey,
      size: 'normal',

      callback: (token: string) => this.zone.run(() => this.tokenCambio.emit(token)),
      'expired-callback': () => this.zone.run(() => this.tokenCambio.emit(null)),
      'error-callback': () => this.zone.run(() => this.tokenCambio.emit(null))
    });
  }

  reiniciar() {
    const grecaptcha = (window as any).grecaptcha;

    if (this.widgetId !== null && grecaptcha?.reset) {
      grecaptcha.reset(this.widgetId);
    }

    this.tokenCambio.emit(null);
  }

  ngOnDestroy() {
    this.widgetId = null;
  }

}