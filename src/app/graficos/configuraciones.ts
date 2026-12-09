import { ChartConfiguration } from 'chart.js';

export type ConfigGrafico = ChartConfiguration<any, any, any>;

export const COLOR = {
  bajo: '#137333',
  medio: '#B06000',
  alto: '#C5221F',
  navy: '#0B132B',
  azul: '#3C4F76',
  dorado: '#C9A35C',
  gris: '#9AA3B2',
};

const BASE = { responsive: true, maintainAspectRatio: false };
const ETIQUETA_TRIMESTRE: Record<string, string> = {
  '1': 'Trimestre 1',
  '2': 'Trimestre 2',
};

export interface Niveles { bajo: number; medio: number; alto: number; }
export type NivelRiesgo = 'bajo' | 'medio' | 'alto';
export type EstadoAlerta = 'nueva' | 'en seguimiento' | 'resuelta';

const interaccion = (manejador?: (elementos: any[]) => void) =>
  manejador
    ? {
        onClick: (_evento: any, elementos: any[]) => { if (elementos.length > 0) manejador(elementos); },
        onHover: (evento: any, elementos: any[]) => {
          const destino = evento?.native?.target;
          if (destino?.style) destino.style.cursor = elementos.length > 0 ? 'pointer' : 'default';
        },
      }
    : {};

const NIVELES_DONA: NivelRiesgo[] = ['bajo', 'medio', 'alto'];
const NIVELES_APILADO: NivelRiesgo[] = ['alto', 'medio', 'bajo'];
const ESTADOS_DONA: EstadoAlerta[] = ['nueva', 'en seguimiento', 'resuelta'];
export const totalNiveles = (n: Niveles) => n.bajo + n.medio + n.alto;

export const configDonaRiesgo = (n: Niveles, alClic?: (nivel: NivelRiesgo) => void): ConfigGrafico => ({
  type: 'doughnut',
  data: {
    labels: ['Riesgo bajo', 'Riesgo medio', 'Riesgo alto'],
    datasets: [{ data: [n.bajo, n.medio, n.alto], backgroundColor: [COLOR.bajo, COLOR.medio, COLOR.alto], borderColor: '#FFFFFF', borderWidth: 2 }],
  },
  options: {
    ...BASE, cutout: '62%', plugins: { legend: { position: 'bottom' } },
    ...interaccion(alClic && ((els) => alClic(NIVELES_DONA[els[0].index]))),
  },
});

export const configBarrasHorizontales = (etiquetas: string[], datos: number[], color: string, titulo: string): ConfigGrafico => ({
  type: 'bar',
  data: { labels: etiquetas, datasets: [{ label: titulo, data: datos, backgroundColor: color, borderRadius: 6 }] },
  options: {
    ...BASE, indexAxis: 'y',
    plugins: { legend: { display: false } },
    scales: { x: { beginAtZero: true, ticks: { precision: 0 } } },
  },
});

export const configPromedioParcial = (filas: { materia: string; parcial: number; promedio: number }[]): ConfigGrafico => {
  const materias = Array.from(new Set(filas.map((f) => f.materia)));
  const paleta = [COLOR.navy, COLOR.dorado, COLOR.azul, COLOR.gris];
  const datasets: any[] = materias.map((m, i) => ({
    label: m,
    data: [1, 2, 3].map((p) => filas.find((f) => f.materia === m && f.parcial === p)?.promedio ?? null),
    borderColor: paleta[i % paleta.length], backgroundColor: paleta[i % paleta.length],
    tension: 0.25, spanGaps: true, pointRadius: 6, pointHoverRadius: 8,
  }));
  datasets.push({
    label: 'Mínimo para aprobar (7)', data: [7, 7, 7],
    borderColor: COLOR.alto, borderDash: [6, 4], pointRadius: 0, borderWidth: 1.5,
  });
  return {
    type: 'line',
    data: { labels: ['Trimestre 1', 'Trimestre 2', 'Trimestre 3'], datasets },
    options: { ...BASE, plugins: { legend: { position: 'bottom' } }, scales: { y: { min: 0, max: 10 } } },
  };
};

export const configAsistencia = (a: { asistio: number; falto: number; justificado: number; atraso: number }): ConfigGrafico => ({
  type: 'bar',
  data: {
    labels: ['Asistió', 'Faltó', 'Justificado', 'Atrasó'],
    datasets: [{ label: 'Registros', data: [a.asistio, a.falto, a.justificado, a.atraso],
      backgroundColor: [COLOR.bajo, COLOR.alto, COLOR.azul, COLOR.medio], borderRadius: 6 }],
  },
  options: { ...BASE, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } },
});

export interface ConteoAsistencia { asistio: number; falto: number; justificado: number; atraso: number; }
export type FilaAsistencia = ConteoAsistencia & { nombre_curso: string; nombre_paralelo: string };
export const totalAsistencia = (f: ConteoAsistencia) => f.asistio + f.falto + f.justificado + f.atraso;

const ESTADOS_ASISTENCIA = [
  { clave: 'asistio', etiqueta: 'Asistió', color: COLOR.bajo },
  { clave: 'justificado', etiqueta: 'Justificado', color: COLOR.azul },
  { clave: 'atraso', etiqueta: 'Atrasó', color: COLOR.medio },
  { clave: 'falto', etiqueta: 'Faltó', color: COLOR.alto },
] as const;

const decimalEs = (v: number) => v.toLocaleString('es', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const etiquetasPorcentaje = {
  id: 'etiquetasPorcentaje',
  afterDatasetsDraw(chart: any) {
    const { ctx } = chart;
    ctx.save();
    ctx.font = '600 11px sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    chart.data.datasets.forEach((_: any, d: number) => {
      chart.getDatasetMeta(d).data.forEach((barra: any, i: number) => {
        const valor = Number(chart.data.datasets[d].data[i]);
        if (valor > 0 && Math.abs(barra.x - barra.base) >= 30) ctx.fillText(`${valor >= 10 ? Math.round(valor) : decimalEs(valor)}%`, (barra.x + barra.base) / 2, barra.y);
      });
    });
    ctx.restore();
  },
};

export const configAsistenciaParalelo = (filas: FilaAsistencia[]): ConfigGrafico => {
  const conDatos = filas.filter((f) => totalAsistencia(f) > 0);
  return {
    type: 'bar',
    data: {
      labels: conDatos.map((f) => `${f.nombre_curso} ${f.nombre_paralelo}`),
      datasets: ESTADOS_ASISTENCIA.map((e) => ({
        label: e.etiqueta,
        data: conDatos.map((f) => (100 * f[e.clave]) / totalAsistencia(f)),
        registros: conDatos.map((f) => f[e.clave]),
        totales: conDatos.map((f) => totalAsistencia(f)),
        backgroundColor: e.color, borderWidth: 0,
      })),
    },
    options: {
      ...BASE, indexAxis: 'y',
      interaction: { mode: 'index', axis: 'y', intersect: false },
      plugins: {
        legend: { position: 'bottom' },
        tooltip: {
          callbacks: {
            label: (ctx: any) => ` ${ctx.dataset.label}: ${decimalEs(Number(ctx.parsed.x))} % (${Number(ctx.dataset.registros?.[ctx.dataIndex] ?? 0).toLocaleString('es')} registros)`,
            footer: (items: any[]) => `Total: ${Number(items[0]?.dataset?.totales?.[items[0].dataIndex] ?? 0).toLocaleString('es')} registros`,
          },
        },
      },
      scales: { x: { stacked: true, min: 0, max: 100, ticks: { callback: (v: any) => `${v}%` } }, y: { stacked: true } },
    },
    plugins: [etiquetasPorcentaje],
  };
};

export const configPrioritarios = (filas: { apellidos: string; nombres: string; nombre_curso: string; nombre_paralelo: string; nivel_riesgo: string; probabilidad: number }[]): ConfigGrafico => ({
  type: 'bar',
  data: {
    labels: filas.map((f) => `${f.apellidos} ${f.nombres}`.trim()),
    datasets: [{
      label: 'Índice de prioridad',
      data: filas.map((f) => Math.round(f.probabilidad * 1000) / 10),
      backgroundColor: filas.map((f) => (f.nivel_riesgo === 'alto' ? COLOR.alto : COLOR.medio)),
      borderRadius: 6,
    }],
  },
  options: {
    ...BASE, indexAxis: 'y',
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { afterLabel: (ctx: any) => `${filas[ctx.dataIndex].nombre_curso} ${filas[ctx.dataIndex].nombre_paralelo} · riesgo ${filas[ctx.dataIndex].nivel_riesgo}` } },
    },
    scales: { x: { min: 0, max: 100, title: { display: true, text: 'Índice de prioridad (relativo; no es una probabilidad real)' } } },
  },
});

export const configEvolucion = (periodos: { trimestre: string; alto: number; medio: number; bajo: number }[]): ConfigGrafico => {
  if (periodos.length < 2) {
    const f = periodos[0];
    return {
      type: 'bar',
      data: {
        labels: ['Riesgo alto', 'Riesgo medio', 'Riesgo bajo'],
        datasets: [{
          label: ETIQUETA_TRIMESTRE[f.trimestre] || f.trimestre,
          data: [f.alto, f.medio, f.bajo],
          backgroundColor: [COLOR.alto, COLOR.medio, COLOR.bajo],
          borderRadius: 6,
        }],
      },
      options: {
        ...BASE,
        plugins: { legend: { display: false }, title: { display: true, text: ETIQUETA_TRIMESTRE[f.trimestre] || f.trimestre } },
        scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
      },
    };
  }

  return {
    type: 'line',
    data: {
      labels: periodos.map((f) => ETIQUETA_TRIMESTRE[f.trimestre] || f.trimestre),
      datasets: [
        { label: 'Riesgo alto', data: periodos.map((f) => f.alto), borderColor: COLOR.alto, backgroundColor: COLOR.alto, tension: 0.25, pointRadius: 5 },
        { label: 'Riesgo medio', data: periodos.map((f) => f.medio), borderColor: COLOR.medio, backgroundColor: COLOR.medio, tension: 0.25, pointRadius: 5 },
        { label: 'Riesgo bajo', data: periodos.map((f) => f.bajo), borderColor: COLOR.bajo, backgroundColor: COLOR.bajo, tension: 0.25, pointRadius: 5 },
      ],
    },
    options: { ...BASE, plugins: { legend: { position: 'bottom' } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } },
  };
};

export const configRiesgoParalelo = (
  filas: { nombre_curso: string; nombre_paralelo: string; alto: number; medio: number; bajo: number }[],
  alClic?: (curso: string, paralelo: string, nivel: NivelRiesgo) => void
): ConfigGrafico => ({
  type: 'bar',
  data: {
    labels: filas.map((f) => `${f.nombre_curso} ${f.nombre_paralelo}`),
    datasets: [
      { label: 'Riesgo alto', data: filas.map((f) => f.alto), backgroundColor: COLOR.alto },
      { label: 'Riesgo medio', data: filas.map((f) => f.medio), backgroundColor: COLOR.medio },
      { label: 'Riesgo bajo', data: filas.map((f) => f.bajo), backgroundColor: COLOR.bajo },
    ],
  },
  options: {
    ...BASE, indexAxis: 'y',
    plugins: { legend: { position: 'bottom' } },
    scales: { x: { stacked: true, beginAtZero: true, ticks: { precision: 0 } }, y: { stacked: true } },
    ...interaccion(alClic && ((els) => {
      const fila = filas[els[0].index];
      alClic(fila.nombre_curso, fila.nombre_paralelo, NIVELES_APILADO[els[0].datasetIndex]);
    })),
  },
});

export const configRendimiento = (filas: { nombre_curso: string; nombre_paralelo: string; promedio: number | null; asistencia_pct: number | null }[]): ConfigGrafico => ({
  type: 'bar',
  data: {
    labels: filas.map((f) => `${f.nombre_curso} ${f.nombre_paralelo}`),
    datasets: [
      { label: 'Promedio (sobre 10)', data: filas.map((f) => f.promedio), backgroundColor: COLOR.navy, borderRadius: 6, yAxisID: 'y' },
      { label: 'Asistencia (%)', data: filas.map((f) => f.asistencia_pct), backgroundColor: COLOR.dorado, borderRadius: 6, yAxisID: 'y1' },
    ],
  },
  options: {
    ...BASE,
    plugins: { legend: { position: 'bottom' } },
    scales: {
      y: { position: 'left', min: 0, max: 10, title: { display: true, text: 'Promedio' } },
      y1: { position: 'right', min: 0, max: 100, grid: { drawOnChartArea: false }, title: { display: true, text: 'Asistencia %' } },
    },
  },
});

export const configAlertasEstado = (e: { nueva: number; 'en seguimiento': number; resuelta: number }, alClic?: (estado: EstadoAlerta) => void): ConfigGrafico => ({
  type: 'doughnut',
  data: {
    labels: ['Nuevas', 'En seguimiento', 'Resueltas'],
    datasets: [{ data: [e.nueva, e['en seguimiento'], e.resuelta], backgroundColor: [COLOR.medio, COLOR.azul, COLOR.bajo], borderColor: '#FFFFFF', borderWidth: 2 }],
  },
  options: {
    ...BASE, cutout: '60%', plugins: { legend: { position: 'bottom' } },
    ...interaccion(alClic && ((els) => alClic(ESTADOS_DONA[els[0].index]))),
  },
});

export const configIntervenciones = (i: { sugerida: number; pendiente: number; completada: number; vencida: number }): ConfigGrafico => ({
  type: 'bar',
  data: {
    labels: ['Sugeridas por decidir', 'Pendientes', 'Completadas', 'Vencidas'],
    datasets: [{ label: 'Intervenciones', data: [i.sugerida, i.pendiente, i.completada, i.vencida], backgroundColor: [COLOR.azul, COLOR.medio, COLOR.bajo, COLOR.alto], borderRadius: 6 }],
  },
  options: { ...BASE, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } },
});

const etiquetasFinBarra = (formato: (valor: number) => string = (v) => String(v)) => ({
  id: 'etiquetasFinBarra',
  afterDatasetsDraw(chart: any) {
    const { ctx, chartArea } = chart;
    ctx.save();
    ctx.font = '600 11px sans-serif';
    ctx.textBaseline = 'middle';
    chart.getDatasetMeta(0).data.forEach((barra: any, i: number) => {
      const valor = chart.data.datasets[0].data[i];
      if (valor === null || valor === undefined) return;
      const texto = formato(Number(valor));
      const recortada = barra.x > chartArea.right;
      const xFin = Math.min(barra.x, chartArea.right);
      if (recortada || xFin + 10 + ctx.measureText(texto).width > chartArea.right) {
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'right';
        ctx.fillText(texto, xFin - (recortada ? 18 : 6), barra.y);
        if (recortada) {
          ctx.beginPath();
          ctx.moveTo(xFin - 14, barra.y - 4);
          ctx.lineTo(xFin - 14, barra.y + 4);
          ctx.lineTo(xFin - 7, barra.y);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        ctx.textAlign = 'left';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#FFFFFF';
        ctx.strokeText(texto, xFin + 6, barra.y);
        ctx.fillStyle = COLOR.navy;
        ctx.fillText(texto, xFin + 6, barra.y);
      }
    });
    ctx.restore();
  },
});

const etiquetasSegmentos = {
  id: 'etiquetasSegmentos',
  afterDatasetsDraw(chart: any) {
    const { ctx } = chart;
    ctx.save();
    ctx.font = '600 11px sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    chart.data.datasets.forEach((_: any, d: number) => {
      chart.getDatasetMeta(d).data.forEach((barra: any, i: number) => {
        const valor = Number(chart.data.datasets[d].data[i]);
        if (valor > 0 && Math.abs(barra.x - barra.base) >= 18) ctx.fillText(String(valor), (barra.x + barra.base) / 2, barra.y);
      });
    });
    ctx.restore();
  },
};

export const configTiempoRespuesta = (
  filas: { nombre: string; apellido: string; mttr_horas: number; casos_atendidos: number }[],
  umbral: number
): ConfigGrafico => {
  const maximo = Math.max(0, ...filas.map((f) => f.mttr_horas));
  const paso = umbral / 2;
  const tope = Math.ceil(Math.max(umbral * 1.25, Math.min(maximo * 1.15, umbral * 4)) / paso) * paso;

  return {
    type: 'bar',
    data: {
      labels: filas.map((f) => `${f.apellido} ${f.nombre}`.trim()),
      datasets: [{
        label: 'Horas hasta la primera acción',
        data: filas.map((f) => f.mttr_horas),
        backgroundColor: filas.map((f) => (f.mttr_horas > umbral ? COLOR.alto : f.mttr_horas > umbral / 2 ? COLOR.medio : COLOR.bajo)),
        borderRadius: 6,
      }],
    },
    options: {
      ...BASE, indexAxis: 'y',
      layout: { padding: { top: 18, right: 8 } },
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (ctx: any) => `${ctx.parsed.x} h`, afterLabel: (ctx: any) => `${filas[ctx.dataIndex].casos_atendidos} caso(s) atendido(s)` } },
      },
      scales: { x: { beginAtZero: true, max: tope, ticks: { stepSize: paso }, title: { display: true, text: 'Horas' } } },
    },
    plugins: [
      {
        id: 'lineaUmbral',
        afterDatasetsDraw(chart: any) {
          const { ctx, chartArea, scales } = chart;
          const x = scales['x'].getPixelForValue(umbral);
          if (x < chartArea.left || x > chartArea.right) return;
          ctx.save();
          ctx.setLineDash([6, 4]);
          ctx.strokeStyle = COLOR.navy;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x, chartArea.top);
          ctx.lineTo(x, chartArea.bottom);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = COLOR.navy;
          ctx.font = '600 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`${umbral} h`, x, chartArea.top - 6);
          ctx.restore();
        },
      },
      etiquetasFinBarra((v) => `${v} h`),
    ],
  };
};

export const configAvanceCasos = (g: { casos: number; con_accion: number; resueltos: number; con_mejora: number }): ConfigGrafico => {
  const datos = [g.casos, g.con_accion, g.resueltos, g.con_mejora];
  return {
    type: 'bar',
    data: {
      labels: ['Casos', 'Con acción registrada', 'Resueltos', 'Resueltos con mejora'],
      datasets: [{ label: 'Casos', data: datos, backgroundColor: [COLOR.gris, COLOR.azul, COLOR.bajo, COLOR.bajo], borderRadius: 6 }],
    },
    options: {
      ...BASE, indexAxis: 'y',
      layout: { padding: { right: 8 } },
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { afterLabel: (ctx: any) => (g.casos > 0 ? `${Math.round((datos[ctx.dataIndex] / g.casos) * 1000) / 10}% de los casos` : '') } },
      },
      scales: { x: { beginAtZero: true, ticks: { precision: 0 } } },
    },
    plugins: [etiquetasFinBarra()],
  };
};

export const configIntervencionesResponsable = (
  filas: { nombre: string; apellido: string; completadas: number; pendientes: number; vencidas: number }[]
): ConfigGrafico => ({
  type: 'bar',
  data: {
    labels: filas.map((f) => `${f.apellido} ${f.nombre}`.trim()),
    datasets: [
      { label: 'Completadas', data: filas.map((f) => f.completadas), backgroundColor: COLOR.bajo },
      { label: 'Pendientes', data: filas.map((f) => f.pendientes), backgroundColor: COLOR.medio },
      { label: 'Vencidas', data: filas.map((f) => f.vencidas), backgroundColor: COLOR.alto },
    ],
  },
  options: {
    ...BASE, indexAxis: 'y',
    plugins: { legend: { position: 'bottom' } },
    scales: { x: { stacked: true, beginAtZero: true, ticks: { precision: 0 } }, y: { stacked: true } },
  },
  plugins: [etiquetasSegmentos],
});