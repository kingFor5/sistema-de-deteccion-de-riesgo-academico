import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { GeneralService } from './general';

export interface Curso {
  id_curso: number;
  nombre_curso: string;
  descripcion?: string;
  nivel: '1ro' | '2do' | '3ro';
  seccion?: 'Matutina' | 'Vespertina';
}

export interface Paralelo {
  id_paralelo: number;
  nombre_paralelo: string;
  id_curso: number;
}

@Injectable({
  providedIn: 'root'
})
export class CursosService {

  private apiUrl: string;

  constructor(
    private http: HttpClient,
    private general: GeneralService,
  ) {
    this.apiUrl = this.general.URLSERV + 'cursos';
  }

  listarCursos(): Observable<Curso[]> {
    return this.http.get<Curso[]>(this.apiUrl);
  }
  listarParalelos(idCurso: number): Observable<Paralelo[]> {
    return this.http.get<Paralelo[]>(`${this.apiUrl}/${idCurso}/paralelos`);
  }
}