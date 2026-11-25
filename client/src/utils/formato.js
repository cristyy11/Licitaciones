export const formatoMXN = (n, decimales = 0) =>
  n === null || n === undefined || Number.isNaN(Number(n))
    ? '—'
    : new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: decimales }).format(n);

export const formatoCompacto = (n) =>
  n === null || n === undefined ? '—' : new Intl.NumberFormat('es-MX', { notation: 'compact', maximumFractionDigits: 1 }).format(n);

export const formatoFecha = (f) =>
  f ? new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(f)) : '—';

export const formatoPct = (p) => (p === null || p === undefined ? '—' : `${p > 0 ? '+' : ''}${Number(p).toFixed(1)}%`);

/** Textos del semáforo en lenguaje ciudadano */
export const SEMAFORO = {
  verde: { etiqueta: 'Precio justo', corto: 'Justo', explicacion: 'Lo que pagó el gobierno está dentro del rango normal (hasta 15 % arriba).' },
  ambar: { etiqueta: 'Margen sospechoso', corto: 'Sospechoso', explicacion: 'El gobierno pagó entre 15 % y 30 % más de lo normal. Vale la pena revisarlo.' },
  rojo: { etiqueta: 'Sobreprecio crítico', corto: 'Crítico', explicacion: 'El gobierno pagó más de 30 % por encima del precio de referencia.' },
  sin_referencia: { etiqueta: 'Sin referencia', corto: 'Sin dato', explicacion: 'Todavía no hay un precio de mercado o un monto publicado para comparar.' }
};

export const TIPO_REFERENCIA = {
  vinculado: 'Precio de mercado vinculado',
  coincidencia: 'Coincidencia automática por nombre',
  presupuesto: 'Presupuesto base de la licitación',
  sin_referencia: 'Sin referencia',
  sin_monto: 'Monto aún no publicado'
};

export const ESTADOS = ['Adjudicado', 'En Evaluación', 'Vigente', 'Concluido', 'Cancelado', 'Desierto'];
