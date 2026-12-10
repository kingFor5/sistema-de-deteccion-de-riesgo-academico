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

// Plugin de Chart.js que escribe el valor en blanco dentro de cada barra horizontal,
// solo si la barra mide al menos `anchoMinimo` píxeles.
const etiquetasEnBarras = (id: string, anchoMinimo: number, formato: (valor: number) => string) => ({
  id,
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
        if (valor > 0 && Math.abs(barra.x - barra.base) >= anchoMinimo) ctx.fillText(formato(valor), (barra.x + barra.base) / 2, barra.y);
      });
    });
    ctx.restore();
  },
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

const etiquetasSegmentos = etiquetasEnBarras('etiquetasSegmentos', 18, (valor) => String(valor));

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