import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { GeneralService } from './general';

export interface CatalogoItem {
  id: number;
  nombre: string;
}

export interface CatalogoGestion extends CatalogoItem {
  activo: boolean;
  en_uso: number;
}

export type TipoCatalogo = 'titulos' | 'especialidades' | 'tipos-contrato' | 'materias';

@Injectable({
  providedIn: 'root'
})
export class CatalogosService {

  private apiUrl: string;

  constructor(
    private http: HttpClient,
    private general: GeneralService
  ) {
    this.apiUrl = this.general.URLSERV + 'catalogos';
  }

  listarTitulos(): Observable<CatalogoItem[]> { return this.listar('titulos'); }
  listarEspecialidades(): Observable<CatalogoItem[]> { return this.listar('especialidades'); }
  listarTiposContrato(): Observable<CatalogoItem[]> { return this.listar('tipos-contrato'); }
  listarMaterias(): Observable<CatalogoItem[]> { return this.listar('materias'); }

  crearTitulo(nombre: string): Observable<CatalogoItem> { return this.crear('titulos', nombre); }
  crearEspecialidad(nombre: string): Observable<CatalogoItem> { return this.crear('especialidades', nombre); }
  crearTipoContrato(nombre: string): Observable<CatalogoItem> { return this.crear('tipos-contrato', nombre); }

  listar(tipo: TipoCatalogo): Observable<CatalogoItem[]> {
    return this.http.get<CatalogoItem[]>(`${this.apiUrl}/${tipo}`);
  }

  crear(tipo: TipoCatalogo, nombre: string): Observable<CatalogoItem> {
    return this.http.post<CatalogoItem>(`${this.apiUrl}/${tipo}`, { nombre });
  }

  listarGestion(tipo: TipoCatalogo): Observable<CatalogoGestion[]> {
    return this.http.get<CatalogoGestion[]>(`${this.apiUrl}/${tipo}/gestion`);
  }

  actualizar(tipo: TipoCatalogo, id: number, cambios: { nombre?: string; activo?: boolean }): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${tipo}/${id}`, cambios);
  }

  eliminar(tipo: TipoCatalogo, id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${tipo}/${id}`);
  }
}