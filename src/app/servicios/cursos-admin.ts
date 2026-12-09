import { Injectable, inject } from '@angular/core';
import { GeneralService } from './general';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface CursoResumen {
  id_curso: number;
  nombre_curso: string;
  descripcion: string | null;
  nivel: '1ro' | '2do' | '3ro';
  seccion: 'Matutina' | 'Vespertina';
  total_paralelos: number;
  total_estudiantes: number;
  periodos_cerrados: number;
  periodos_totales: number;
}

export interface MateriaParalelo {
  id_asignatura: number;
  nombre_asignatura: string;
  docente: string;
  trimestres_cerrados?: number[];
}

export interface ParaleloDetalle {
  id_paralelo: number;
  nombre_paralelo: string;
  tutor: { id_docente: number; nombre: string; apellido: string } | null;
  total_estudiantes: number;
  materias: MateriaParalelo[];
}

@Injectable({
  providedIn: 'root'
})
export class CursosAdminService {

  private apiUrl = inject(GeneralService).URLSERV + 'cursos';

  constructor(private http: HttpClient) {}

  obtenerResumenAdmin(): Observable<CursoResumen[]> {
    return this.http.get<CursoResumen[]>(`${this.apiUrl}/resumen-admin`);
  }

  obtenerDetalleAdmin(idCurso: number): Observable<ParaleloDetalle[]> {
    return this.http.get<ParaleloDetalle[]>(`${this.apiUrl}/${idCurso}/detalle-admin`);
  }

  crearParalelo(idCurso: number, nombreParalelo: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/${idCurso}/paralelos`, { nombre_paralelo: nombreParalelo });
  }

  actualizarJornada(idCurso: number, seccion: 'Matutina' | 'Vespertina'): Observable<any> {
    return this.http.put(`${this.apiUrl}/${idCurso}/jornada`, { seccion });
  }

  asignarTutor(idParalelo: number, idTutor: number | null): Observable<any> {
    return this.http.put(`${this.apiUrl}/paralelos/${idParalelo}/tutor`, { id_tutor: idTutor });
  }
}