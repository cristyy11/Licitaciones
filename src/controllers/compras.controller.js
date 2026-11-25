const mongoose = require('mongoose');
const CompraPublica = require('../models/CompraPublica');
const PrecioMercado = require('../models/PrecioMercado');
const { analizarCompra, resumir } = require('../services/analisis.service');
const { consultarPostor } = require('../services/postor.service');
const { mapearFila, leerArchivo, guardarSinDuplicados, revincularPorNombre, firma } = require('../services/importacion.service');
const { generarCSV } = require('../utils/csv');
const { escapar } = require('./precios.controller');

const CAMPOS_EDITABLES = [
  'titulo_licitacion', 'dependencia', 'descripcion_bienes', 'presupuesto_base', 'monto_adjudicado', 'estado',
  'fecha_publicacion', 'producto_referencia_id', 'cantidad', 'folio', 'fuente_url', 'tipo_procedimiento'
];

function tomarCampos(body = {}) {
  const datos = {};
  for (const c of CAMPOS_EDITABLES) if (body[c] !== undefined) datos[c] = body[c] === '' ? null : body[c];
  if (datos.producto_referencia_id && !mongoose.isValidObjectId(datos.producto_referencia_id)) datos.producto_referencia_id = null;
  return datos;
}

/** Construye el filtro de MongoDB a partir de la query (compartido por listado y exportación CSV). */
function construirFiltro(q) {
  const filtro = {};
  if (q.buscar) {
    const rx = { $regex: escapar(q.buscar.trim()), $options: 'i' };
    filtro.$or = [{ titulo_licitacion: rx }, { descripcion_bienes: rx }, { dependencia: rx }, { folio: rx }];
  }
  if (q.dependencia) filtro.dependencia = { $regex: escapar(q.dependencia), $options: 'i' };
  if (q.estado) filtro.estado = q.estado;
  if (q.origen) filtro.origen = q.origen;
  if (q.desde || q.hasta) {
    filtro.fecha_publicacion = {};
    if (q.desde) filtro.fecha_publicacion.$gte = new Date(q.desde);
    if (q.hasta) filtro.fecha_publicacion.$lte = new Date(`${q.hasta}T23:59:59`);
  }
  return filtro;
}

/** Consulta + análisis de sobreprecio; aplica el filtro por nivel de alerta (calculado). */
async function consultarConAnalisis(query) {
  const [compras, precios] = await Promise.all([
    CompraPublica.find(construirFiltro(query))
      .populate('producto_referencia_id')
      .populate('usuario_id', 'nombre correo rol')
      .sort({ fecha_publicacion: -1 })
      .limit(Math.min(Number(query.limite) || 500, 2000))
      .lean(),
    PrecioMercado.find().lean()
  ]);
  let resultado = compras.map((c) => ({ ...c, analisis: analizarCompra(c, precios) }));
  if (query.alerta) {
    const niveles = String(query.alerta).split(',');
    resultado = resultado.filter((c) => niveles.includes(c.analisis.alerta));
  }
  if (query.orden === 'sobreprecio') {
    resultado.sort((a, b) => (b.analisis.porcentaje_sobreprecio ?? -Infinity) - (a.analisis.porcentaje_sobreprecio ?? -Infinity));
  }
  return resultado;
}

// ---------------------------------------------------------------- públicos

/** GET /api/compras_publicas  ?buscar&dependencia&estado&alerta&origen&desde&hasta&orden&limite */
async function listar(req, res) {
  const compras = await consultarConAnalisis(req.query);
  res.json({ total: compras.length, resumen: resumir(compras), compras });
}

/** GET /api/compras_publicas/dependencias  -> catálogo para el filtro */
async function dependencias(_req, res) {
  const lista = await CompraPublica.distinct('dependencia');
  res.json(lista.sort((a, b) => a.localeCompare(b, 'es')));
}

/** GET /api/compras_publicas/:id */
async function obtener(req, res) {
  const compra = await CompraPublica.findById(req.params.id).populate('producto_referencia_id').populate('usuario_id', 'nombre correo rol').lean();
  if (!compra) return res.status(404).json({ mensaje: 'Compra no encontrada' });
  res.json(compra);
}

/** GET /api/compras_publicas/:id/comparar  -> reporte de comparación (RF02, RF03) */
async function comparar(req, res) {
  const compra = await CompraPublica.findById(req.params.id).populate('producto_referencia_id').lean();
  if (!compra) return res.status(404).json({ mensaje: 'Compra no encontrada' });
  const precios = await PrecioMercado.find().lean();
  const analisis = analizarCompra(compra, precios);
  res.json({
    compra,
    ...analisis,
    // claves heredadas de la versión 1 para compatibilidad
    precio_mercado: analisis.valor_referencia
  });
}

/** POST /api/compras_publicas/:id/reportar  -> un ciudadano marca la compra como sospechosa (sin login) */
async function reportar(req, res) {
  const compra = await CompraPublica.findByIdAndUpdate(req.params.id, { $inc: { reportes_ciudadanos: 1 } }, { returnDocument: 'after' });
  if (!compra) return res.status(404).json({ mensaje: 'Compra no encontrada' });
  res.json({ mensaje: 'Gracias, tu reporte quedó registrado.', reportes_ciudadanos: compra.reportes_ciudadanos });
}

/** GET /api/compras_publicas/exportar/csv  -> descarga real respetando filtros (RF04) */
async function exportarCSV(req, res) {
  const compras = await consultarConAnalisis({ ...req.query, limite: 2000 });
  const etiquetas = { verde: 'Precio justo', ambar: 'Margen sospechoso', rojo: 'Sobreprecio crítico', sin_referencia: 'Sin referencia' };
  const columnas = [
    { titulo: 'ID', valor: (c) => c._id },
    { titulo: 'Folio', valor: (c) => c.folio },
    { titulo: 'Título de la licitación', valor: (c) => c.titulo_licitacion },
    { titulo: 'Dependencia', valor: (c) => c.dependencia },
    { titulo: 'Descripción de bienes', valor: (c) => c.descripcion_bienes },
    { titulo: 'Cantidad', valor: (c) => c.cantidad },
    { titulo: 'Presupuesto base (MXN)', valor: (c) => c.presupuesto_base },
    { titulo: 'Monto adjudicado (MXN)', valor: (c) => c.monto_adjudicado },
    { titulo: 'Tipo de referencia', valor: (c) => c.analisis.tipo_referencia },
    { titulo: 'Referencia usada', valor: (c) => c.analisis.etiqueta_referencia },
    { titulo: 'Valor de referencia (MXN)', valor: (c) => c.analisis.valor_referencia },
    { titulo: 'Diferencia (MXN)', valor: (c) => c.analisis.diferencia },
    { titulo: 'Sobreprecio (%)', valor: (c) => c.analisis.porcentaje_sobreprecio },
    { titulo: 'Semáforo', valor: (c) => etiquetas[c.analisis.alerta] },
    { titulo: 'Estado', valor: (c) => c.estado },
    { titulo: 'Fecha de publicación', valor: (c) => (c.fecha_publicacion ? new Date(c.fecha_publicacion) : '') },
    { titulo: 'Origen', valor: (c) => c.origen },
    { titulo: 'Reportes ciudadanos', valor: (c) => c.reportes_ciudadanos || 0 },
    { titulo: 'Fuente', valor: (c) => c.fuente_url }
  ];
  const csv = generarCSV(columnas, compras);
  const fecha = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="contratos_jalisco_${fecha}.csv"`);
  res.setHeader('X-Total-Registros', String(compras.length));
  res.send(csv);
}

// ---------------------------------------------------------------- administrador

async function crear(req, res) {
  const compra = await CompraPublica.create({ ...tomarCampos(req.body), usuario_id: req.usuario.id, origen: 'manual' });
  res.status(201).json({ mensaje: 'Compra registrada correctamente', compra });
}

async function actualizar(req, res) {
  const compra = await CompraPublica.findByIdAndUpdate(req.params.id, tomarCampos(req.body), { returnDocument: 'after', runValidators: true });
  if (!compra) return res.status(404).json({ mensaje: 'Compra no encontrada' });
  res.json({ mensaje: 'Compra actualizada correctamente', compra });
}

async function eliminar(req, res) {
  const compra = await CompraPublica.findByIdAndDelete(req.params.id);
  if (!compra) return res.status(404).json({ mensaje: 'Compra no encontrada' });
  res.json({ mensaje: 'Compra eliminada correctamente' });
}

/** POST /api/compras_publicas/sync  -> arreglo JSON; inserta sin duplicar */
async function sincronizar(req, res) {
  const datos = Array.isArray(req.body) ? req.body : req.body && Array.isArray(req.body.compras) ? req.body.compras : null;
  if (!datos) return res.status(400).json({ mensaje: 'Se esperaba un arreglo de contratos en JSON' });
  const resumen = await guardarSinDuplicados(datos.map((f) => mapearFila(f, 'sync')), req.usuario.id);
  const vinculos = await revincularPorNombre();
  res.status(201).json({ mensaje: `${resumen.insertados} contratos sincronizados`, ...resumen, vinculos });
}

/** POST /api/compras_publicas/importar-archivo  (multipart, campo "archivo": .json o .csv) */
async function importarArchivo(req, res) {
  if (!req.file) return res.status(400).json({ mensaje: 'Adjunta un archivo .json o .csv en el campo "archivo".' });
  let filas;
  try {
    filas = leerArchivo(req.file.buffer, req.file.originalname);
  } catch (err) {
    return res.status(400).json({ mensaje: `No se pudo leer el archivo: ${err.message}` });
  }
  const resumen = await guardarSinDuplicados(filas.map((f) => mapearFila(f, 'archivo')), req.usuario.id);
  const vinculos = await revincularPorNombre();
  res.status(201).json({ mensaje: `Archivo procesado: ${resumen.insertados} nuevos registros`, archivo: req.file.originalname, ...resumen, vinculos });
}

/** POST /api/compras_publicas/importar-api  { palabra, fuente, paginas, soloJalisco } */
async function importarAPI(req, res) {
  const { palabra = '', fuente = 'estatales', paginas = 1, soloJalisco = true } = req.body || {};
  if (!['estatales', 'federales', 'ambas'].includes(fuente)) return res.status(400).json({ mensaje: 'fuente debe ser estatales, federales o ambas' });

  const consulta = await consultarPostor({ palabra: String(palabra).trim(), fuente, paginas, soloJalisco: soloJalisco !== false });
  if (!consulta.registros.length) {
    return res.status(502).json({
      mensaje: 'La API de Postor no devolvió registros y no hay respaldo disponible.',
      avisos: consulta.avisos,
      sugerencia: 'Intenta con otra palabra clave o usa la importación por archivo JSON/CSV.'
    });
  }
  const resumen = await guardarSinDuplicados(consulta.registros, req.usuario.id);
  const vinculos = await revincularPorNombre();
  res.status(201).json({
    mensaje: `Importación desde Postor: ${resumen.insertados} nuevos, ${resumen.duplicados} ya existían`,
    fuentes: consulta.fuentes_consultadas,
    uso_respaldo: consulta.uso_respaldo,
    avisos: consulta.avisos,
    ...resumen,
    vinculos,
    atribucion: 'Datos: Postor (postor.com.mx) con información de ComprasMX y portales estatales · CC BY 4.0'
  });
}

/** POST /api/compras_publicas/revincular  -> vuelve a buscar precios de mercado por nombre */
async function revincular(_req, res) {
  const r = await revincularPorNombre();
  res.json({ mensaje: `${r.vinculadas} de ${r.revisadas} compras quedaron vinculadas a un precio de mercado`, ...r });
}

/**
 * DELETE /api/compras_publicas/depurar  { criterio, origen? }
 * criterio: duplicados | sin_monto | origen | reportes_cero
 */
async function depurar(req, res) {
  const { criterio, origen } = req.body || {};
  let eliminados = 0;

  if (criterio === 'duplicados') {
    const todas = await CompraPublica.find({}, 'titulo_licitacion dependencia fecha_publicacion folio createdAt').sort({ createdAt: 1 }).lean();
    const vistos = new Set();
    const aBorrar = [];
    for (const c of todas) {
      const f = firma(c);
      if (vistos.has(f)) aBorrar.push(c._id);
      else vistos.add(f);
    }
    if (aBorrar.length) eliminados = (await CompraPublica.deleteMany({ _id: { $in: aBorrar } })).deletedCount;
  } else if (criterio === 'sin_monto') {
    eliminados = (await CompraPublica.deleteMany({ $or: [{ monto_adjudicado: null }, { monto_adjudicado: 0 }] })).deletedCount;
  } else if (criterio === 'origen' && origen) {
    eliminados = (await CompraPublica.deleteMany({ origen })).deletedCount;
  } else {
    return res.status(400).json({ mensaje: 'Criterio no válido. Usa: duplicados, sin_monto u origen (con el campo origen).' });
  }
  res.json({ mensaje: `Depuración completada: ${eliminados} registro(s) eliminados`, eliminados });
}

module.exports = {
  listar, dependencias, obtener, comparar, reportar, exportarCSV,
  crear, actualizar, eliminar, sincronizar, importarArchivo, importarAPI, revincular, depurar,
  construirFiltro
};
