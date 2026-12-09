import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { GeneralService } from './general';

export interface ResultadosAnio {
  promovido: number;
  no_promovido: number;
  graduado: number;
  retirado: number;
}

export interface AnioLectivo {
  id_anio_lectivo: number;
  nombre: string;
  fecha_inicio: string;
  fecha_fin: string | null;
  estado: 'planificado' | 'vigente' | 'cerrado';
  fecha_cierre: string | null;
  cerrado_por: string | null;
  resultados: ResultadosAnio;
}

export interface ResumenCierre extends ResultadosAnio {
  total: number;
  sin_notas: number;
}

export interface FilaCurso extends ResultadosAnio {
  curso: string;
  paralelo: string;
  total: number;
  sin_notas: number;
}

export interface Bloqueo {
  tipo: 'sin_notas' | 'sin_paralelo_siguiente' | 'trimestres_abiertos';
  cantidad: number;
  mensaje: string;
  ejemplos?: { id_estudiante: number; nombre: string; curso: string; paralelo: string }[];
  detalle?: { curso: string; paralelo: string; curso_siguiente?: string | null; estudiantes?: number; trimestre?: number; materias?: string[] }[];
}

export interface VistaPreviaCierre {
  anio: { id_anio_lectivo: number; nombre: string; fecha_inicio: string; estado: string };
  regla: { promedio_aprobacion: number };
  sugerencia: { nombre: string; fecha_inicio: string };
  resumen: ResumenCierre;
  por_curso: FilaCurso[];
  bloqueos: Bloqueo[];
  puede_cerrar: boolean;
  frase_confirmacion: string;
}

export interface DatosCierre {
  nombre: string;
  fecha_inicio: string;
  fecha_fin?: string | null;
  confirmacion: string;
}

export interface RespuestaCierre {
  message: string;
  anio_cerrado: string;
  anio_nuevo: string;
  resultados: { resultado: string; estudiantes: number }[];
}

@Injectable({ providedIn: 'root' })
export class AnioLectivoService {
  private apiUrl: string;

  constructor(private http: HttpClient, private general: GeneralService) {
    this.apiUrl = this.general.URLSERV + 'anio-lectivo';
  }

  listar(): Observable<AnioLectivo[]> {
    return this.http.get<AnioLectivo[]>(this.apiUrl);
  }

  vistaPrevia(): Observable<VistaPreviaCierre> {
    return this.http.get<VistaPreviaCierre>(`${this.apiUrl}/cierre/vista-previa`);
  }

  cerrar(datos: DatosCierre): Observable<RespuestaCierre> {
    return this.http.post<RespuestaCierre>(`${this.apiUrl}/cierre`, datos);
  }
}