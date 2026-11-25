/**
 * Importación masiva desde archivos JSON / CSV y sincronización.
 * Acepta encabezados con nombres del esquema o alias comunes (en español o inglés).
 */
const { parse } = require('csv-parse/sync');
const mongoose = require('mongoose');
const CompraPublica = require('../models/CompraPublica');
const PrecioMercado = require('../models/PrecioMercado');
const { normalizar } = require('./analisis.service');

const ALIAS = {
  titulo_licitacion: ['titulo_licitacion', 'titulo', 'title', 'nombre_procedimiento', 'licitacion', 'concepto'],
  dependencia: ['dependencia', 'buyername', 'comprador', 'entidad', 'unidad_compradora'],
  descripcion_bienes: ['descripcion_bienes', 'descripcion', 'description', 'bienes', 'detalle'],
  presupuesto_base: ['presupuesto_base', 'presupuesto', 'budget', 'monto_estimado'],
  monto_adjudicado: ['monto_adjudicado', 'monto', 'importe', 'amount', 'monto_contrato', 'precio_pagado'],
  estado: ['estado', 'estatus', 'status'],
  fecha_publicacion: ['fecha_publicacion', 'fecha', 'publishedat', 'published_at'],
  cantidad: ['cantidad', 'qty', 'piezas'],
  folio: ['folio', 'numero_procedimiento', 'procedurenumber', 'numero'],
  id_externo: ['id_externo', 'external_id'],
  fuente_url: ['fuente_url', 'url', 'html_url', 'postor_url', 'fuente'],
  producto_referencia_id: ['producto_referencia_id', 'precio_mercado_id', 'preciomercadoid'],
  tipo_procedimiento: ['tipo_procedimiento', 'method', 'metodo']
};

const clave = (k) => normalizar(k).replace(/\s+/g, '_');

function aNumero(valor) {
  if (valor === null || valor === undefined || valor === '') return null;
  const n = Number(String(valor).replace(/[$,\s]/g, ''));
  return Number.isFinite(n) ? n : null;
}

function normalizarEstado(valor) {
  const s = normalizar(valor);
  const mapa = {
    adjudicado: 'Adjudicado',
    'en evaluacion': 'En Evaluación',
    evaluacion: 'En Evaluación',
    vigente: 'Vigente',
    cancelado: 'Cancelado',
    desierto: 'Desierto',
    concluido: 'Concluido'
  };
  return mapa[s] || (s.includes('adjud') ? 'Adjudicado' : s.includes('evalu') ? 'En Evaluación' : 'Vigente');
}

/** Convierte una fila arbitraria al esquema de compras_publicas. */
function mapearFila(fila, origen = 'archivo') {
  const plano = {};
  for (const [k, v] of Object.entries(fila || {})) plano[clave(k)] = v;
  const tomar = (campo) => {
    for (const alias of ALIAS[campo]) if (plano[alias] !== undefined && plano[alias] !== '') return plano[alias];
    return undefined;
  };

  const doc = {
    titulo_licitacion: tomar('titulo_licitacion'),
    dependencia: tomar('dependencia'),
    descripcion_bienes: tomar('descripcion_bienes') || '',
    presupuesto_base: aNumero(tomar('presupuesto_base')),
    monto_adjudicado: aNumero(tomar('monto_adjudicado')),
    estado: tomar('estado') ? normalizarEstado(tomar('estado')) : 'Adjudicado',
    cantidad: aNumero(tomar('cantidad')) || 1,
    folio: tomar('folio') || null,
    fuente_url: tomar('fuente_url') || null,
    tipo_procedimiento: tomar('tipo_procedimiento') || null,
    origen
  };
  const fecha = tomar('fecha_publicacion');
  if (fecha) {
    const f = new Date(fecha);
    if (!Number.isNaN(f.getTime())) doc.fecha_publicacion = f;
  }
  const idExt = tomar('id_externo');
  if (idExt) doc.id_externo = String(idExt);
  const ref = tomar('producto_referencia_id');
  if (ref && mongoose.isValidObjectId(ref)) doc.producto_referencia_id = ref;
  return doc;
}

/** Lee el buffer de un archivo subido (.json o .csv) y regresa filas. */
function leerArchivo(buffer, nombreArchivo = '') {
  const texto = buffer.toString('utf8').replace(/^﻿/, '');
  const esJSON = nombreArchivo.toLowerCase().endsWith('.json') || /^\s*[[{]/.test(texto);
  if (esJSON) {
    const json = JSON.parse(texto);
    if (Array.isArray(json)) return json;
    if (Array.isArray(json.data)) return json.data;
    if (Array.isArray(json.compras)) return json.compras;
    throw new Error('El JSON debe ser un arreglo de contratos (o un objeto con la propiedad "data").');
  }
  const delimitador = (texto.split('\n')[0].match(/;/g) || []).length > (texto.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  return parse(texto, { columns: true, skip_empty_lines: true, trim: true, delimiter: delimitador, relax_column_count: true });
}

/** Firma usada para detectar duplicados de registros sin id_externo. */
function firma(doc) {
  const fecha = doc.fecha_publicacion ? new Date(doc.fecha_publicacion).toISOString().slice(0, 10) : '';
  return `${normalizar(doc.folio || doc.titulo_licitacion)}|${normalizar(doc.dependencia)}|${fecha}`;
}

/**
 * Inserta o actualiza registros evitando duplicados.
 * - Si traen id_externo: upsert por id_externo.
 * - Si no: se compara su firma (folio/título + dependencia + fecha) con lo existente.
 */
async function guardarSinDuplicados(docs, usuarioId) {
  const resumen = { recibidos: docs.length, insertados: 0, actualizados: 0, duplicados: 0, invalidos: 0, errores: [] };

  const existentes = await CompraPublica.find({}, 'titulo_licitacion dependencia fecha_publicacion folio').lean();
  const firmas = new Set(existentes.map(firma));

  for (const [i, doc] of docs.entries()) {
    if (!doc.titulo_licitacion || !doc.dependencia) {
      resumen.invalidos++;
      if (resumen.errores.length < 10) resumen.errores.push(`Fila ${i + 1}: falta título o dependencia`);
      continue;
    }
    if (usuarioId) doc.usuario_id = usuarioId;
    try {
      if (doc.id_externo) {
        const previo = await CompraPublica.findOne({ id_externo: doc.id_externo });
        if (previo) {
          // Solo se refrescan datos de la fuente; no se pisan montos capturados a mano
          const cambios = { estado: doc.estado, titulo_licitacion: doc.titulo_licitacion, fuente_url: doc.fuente_url };
          if (doc.monto_adjudicado) cambios.monto_adjudicado = doc.monto_adjudicado;
          if (doc.presupuesto_base) cambios.presupuesto_base = doc.presupuesto_base;
          await CompraPublica.updateOne({ _id: previo._id }, { $set: cambios });
          resumen.duplicados++;
          continue;
        }
      } else if (firmas.has(firma(doc))) {
        resumen.duplicados++;
        continue;
      }
      await CompraPublica.create(doc);
      firmas.add(firma(doc));
      resumen.insertados++;
    } catch (err) {
      resumen.invalidos++;
      if (resumen.errores.length < 10) resumen.errores.push(`Fila ${i + 1}: ${err.message}`);
    }
  }
  return resumen;
}

/** Recorre las compras sin producto vinculado y les asigna la mejor coincidencia de precio_mercado. */
async function revincularPorNombre() {
  const { buscarCoincidencia } = require('./analisis.service');
  const precios = await PrecioMercado.find().lean();
  const compras = await CompraPublica.find({ producto_referencia_id: null });
  let vinculadas = 0;
  for (const compra of compras) {
    const match = buscarCoincidencia(compra, precios);
    if (match) {
      compra.producto_referencia_id = match._id;
      await compra.save();
      vinculadas++;
    }
  }
  return { revisadas: compras.length, vinculadas };
}

module.exports = { mapearFila, leerArchivo, guardarSinDuplicados, revincularPorNombre, firma };
