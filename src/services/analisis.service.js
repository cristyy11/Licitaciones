/**
 * Lógica de negocio: comparación inteligente y cálculo de sobreprecios.
 *
 * Orden de referencia usado para comparar una compra:
 *   1. "vinculado"   -> producto_referencia_id apunta a un precio de mercado
 *   2. "coincidencia" -> se encontró un precio de mercado cuyo nombre coincide con el título/descripción
 *   3. "presupuesto" -> se compara contra el presupuesto_base de la propia licitación
 *   4. "sin_referencia" -> no hay contra qué comparar (o falta el monto adjudicado)
 *
 * Semáforo (RF03):
 *   verde  -> sobreprecio <= 15 %
 *   ambar  -> sobreprecio > 15 % y <= 30 %
 *   rojo   -> sobreprecio > 30 %
 */
const UMBRAL_AMBAR = 15;
const UMBRAL_ROJO = 30;

const PALABRAS_VACIAS = new Set([
  'de', 'la', 'el', 'los', 'las', 'del', 'para', 'por', 'con', 'en', 'y', 'a', 'al', 'un', 'una',
  'adquisicion', 'compra', 'suministro', 'servicio', 'servicios', 'contratacion', 'licitacion',
  'publica', 'local', 'nacional', 'estatal', 'jalisco', 'gobierno', 'secretaria', 'pieza', 'piezas', 'lote'
]);

function normalizar(texto) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9ñ\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokens(texto) {
  return normalizar(texto)
    .split(' ')
    .filter((t) => t.length > 2 && !PALABRAS_VACIAS.has(t))
    // singularización simple: "laptops" -> "laptop", "patrullas" -> "patrulla"
    .map((t) => (t.length > 4 && t.endsWith('es') ? t.slice(0, -2) : t.length > 3 && t.endsWith('s') ? t.slice(0, -1) : t));
}

/**
 * Busca el precio de mercado que mejor coincide por nombre.
 * Devuelve el documento o null si la coincidencia es débil.
 */
function buscarCoincidencia(compra, precios) {
  const textoCompra = new Set(tokens(`${compra.titulo_licitacion} ${compra.descripcion_bienes}`));
  if (!textoCompra.size) return null;

  let mejor = null;
  let mejorPuntaje = 0;
  for (const precio of precios) {
    const tk = tokens(precio.nombre_producto);
    if (!tk.length) continue;
    const comunes = tk.filter((t) => textoCompra.has(t)).length;
    const puntaje = comunes / tk.length; // % de palabras del producto presentes en la compra
    if (comunes >= 1 && puntaje > mejorPuntaje) {
      mejor = precio;
      mejorPuntaje = puntaje;
    }
  }
  // Se exige que al menos la mitad del nombre del producto aparezca en la compra
  return mejorPuntaje >= 0.5 ? mejor : null;
}

function nivelAlerta(porcentaje) {
  if (porcentaje === null || Number.isNaN(porcentaje)) return 'sin_referencia';
  if (porcentaje > UMBRAL_ROJO) return 'rojo';
  if (porcentaje > UMBRAL_AMBAR) return 'ambar';
  return 'verde';
}

const redondear = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

/**
 * Analiza una compra (documento plano o de Mongoose) contra la lista de precios de mercado.
 * @returns objeto "analisis" que se adjunta a la respuesta de la API.
 */
function analizarCompra(compra, precios = []) {
  const monto = Number(compra.monto_adjudicado);
  const cantidad = Math.max(1, Number(compra.cantidad) || 1);
  const tieneMonto = Number.isFinite(monto) && monto > 0;

  let tipo = 'sin_referencia';
  let precioRef = null;
  let valorReferencia = null;
  let etiqueta = 'Sin referencia para comparar';

  const vinculado =
    compra.producto_referencia_id && typeof compra.producto_referencia_id === 'object' && compra.producto_referencia_id.precio_promedio_mercado
      ? compra.producto_referencia_id
      : null;

  if (vinculado) {
    tipo = 'vinculado';
    precioRef = vinculado;
  } else {
    const coincidencia = buscarCoincidencia(compra, precios);
    if (coincidencia) {
      tipo = 'coincidencia';
      precioRef = coincidencia;
    }
  }

  if (precioRef) {
    valorReferencia = precioRef.precio_promedio_mercado * cantidad;
    etiqueta =
      tipo === 'vinculado'
        ? `Precio de mercado vinculado: ${precioRef.nombre_producto}`
        : `Coincidencia automática por nombre: ${precioRef.nombre_producto}`;
  } else if (Number(compra.presupuesto_base) > 0) {
    tipo = 'presupuesto';
    valorReferencia = Number(compra.presupuesto_base);
    etiqueta = 'Comparado contra el presupuesto base de la licitación';
  }

  let diferencia = null;
  let porcentaje = null;
  if (tieneMonto && valorReferencia > 0) {
    diferencia = redondear(monto - valorReferencia);
    porcentaje = redondear((diferencia / valorReferencia) * 100);
  } else if (!tieneMonto) {
    etiqueta = 'Monto adjudicado aún no publicado';
    tipo = valorReferencia ? tipo : 'sin_referencia';
  }

  return {
    tipo_referencia: tieneMonto ? tipo : 'sin_monto',
    etiqueta_referencia: etiqueta,
    precio_referencia: precioRef
      ? {
          _id: precioRef._id,
          nombre_producto: precioRef.nombre_producto,
          categoria: precioRef.categoria,
          precio_promedio_mercado: precioRef.precio_promedio_mercado,
          unidad_medida: precioRef.unidad_medida,
          fecha_actualizacion: precioRef.fecha_actualizacion
        }
      : null,
    cantidad,
    monto_gobierno: tieneMonto ? monto : null,
    valor_referencia: valorReferencia !== null ? redondear(valorReferencia) : null,
    diferencia,
    porcentaje_sobreprecio: porcentaje,
    alerta: tieneMonto ? nivelAlerta(porcentaje) : 'sin_referencia'
  };
}

/** Agrega estadísticas para los KPIs del portal. */
function resumir(compras) {
  const r = { total: compras.length, gasto_total: 0, verde: 0, ambar: 0, rojo: 0, sin_referencia: 0, sobreprecio_total: 0 };
  for (const c of compras) {
    r.gasto_total += Number(c.monto_adjudicado) || 0;
    r[c.analisis.alerta] += 1;
    if (c.analisis.diferencia > 0 && c.analisis.alerta !== 'verde') r.sobreprecio_total += c.analisis.diferencia;
  }
  r.gasto_total = redondear(r.gasto_total);
  r.sobreprecio_total = redondear(r.sobreprecio_total);
  return r;
}

module.exports = {
  UMBRAL_AMBAR,
  UMBRAL_ROJO,
  normalizar,
  tokens,
  buscarCoincidencia,
  nivelAlerta,
  analizarCompra,
  resumir
};
