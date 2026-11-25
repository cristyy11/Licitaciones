const PrecioMercado = require('../models/PrecioMercado');
const CompraPublica = require('../models/CompraPublica');

const CAMPOS = ['nombre_producto', 'categoria', 'precio_promedio_mercado', 'unidad_medida'];
const tomar = (body) => Object.fromEntries(CAMPOS.filter((c) => body[c] !== undefined).map((c) => [c, body[c]]));

/** GET /api/precios_mercado?buscar=&categoria= */
async function listar(req, res) {
  const { buscar, categoria } = req.query;
  const filtro = {};
  if (buscar) filtro.nombre_producto = { $regex: escapar(buscar), $options: 'i' };
  if (categoria) filtro.categoria = categoria;
  const precios = await PrecioMercado.find(filtro).sort({ categoria: 1, nombre_producto: 1 });
  res.json(precios);
}

async function obtener(req, res) {
  const precio = await PrecioMercado.findById(req.params.id);
  if (!precio) return res.status(404).json({ mensaje: 'Precio no encontrado' });
  res.json(precio);
}

async function crear(req, res) {
  const precio = await PrecioMercado.create(tomar(req.body || {}));
  res.status(201).json({ mensaje: 'Precio registrado correctamente', precio });
}

async function actualizar(req, res) {
  const cambios = { ...tomar(req.body || {}), fecha_actualizacion: new Date() };
  const precio = await PrecioMercado.findByIdAndUpdate(req.params.id, cambios, { returnDocument: 'after', runValidators: true });
  if (!precio) return res.status(404).json({ mensaje: 'Precio no encontrado' });
  res.json({ mensaje: 'Precio actualizado correctamente', precio });
}

async function eliminar(req, res) {
  const precio = await PrecioMercado.findByIdAndDelete(req.params.id);
  if (!precio) return res.status(404).json({ mensaje: 'Precio no encontrado' });
  // Integridad referencial: las compras que lo usaban quedan sin vínculo
  const { modifiedCount } = await CompraPublica.updateMany({ producto_referencia_id: precio._id }, { $set: { producto_referencia_id: null } });
  res.json({ mensaje: 'Precio eliminado correctamente', compras_desvinculadas: modifiedCount });
}

function escapar(texto) {
  return String(texto).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = { listar, obtener, crear, actualizar, eliminar, escapar };
