import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class GeneralService {
  // En desarrollo apunta al backend local; al compilar para producción (ng build)
  // se usa la URL de environment.prod.ts.
  private readonly servidor: string = environment.apiUrl.replace(/\/+$/, '');

  public readonly URLSERV: string = `${this.servidor}/api/`;

  public readonly URLSOCKET: string = this.servidor;
}
