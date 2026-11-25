const mongoose = require('mongoose');
const CompraPublica = require('../models/CompraPublica');
const PrecioMercado = require('../models/PrecioMercado');
const Usuario = require('../models/Usuario');

/** GET /api/sistema/salud  (público) */
function salud(_req, res) {
  const estados = ['desconectado', 'conectado', 'conectando', 'desconectando'];
  res.json({
    ok: mongoose.connection.readyState === 1,
    base_datos: estados[mongoose.connection.readyState] || 'desconocido',
    nombre_bd: mongoose.connection.name || null,
    hora_servidor: new Date().toISOString()
  });
}

/** GET /api/sistema/estado  (admin) -> conteos para el panel de depuración */
async function estado(_req, res) {
  const [compras, precios, usuarios, porOrigen, porEstado, sinMonto, sinVinculo] = await Promise.all([
    CompraPublica.countDocuments(),
    PrecioMercado.countDocuments(),
    Usuario.countDocuments(),
    CompraPublica.aggregate([{ $group: { _id: '$origen', total: { $sum: 1 } } }]),
    CompraPublica.aggregate([{ $group: { _id: '$estado', total: { $sum: 1 } } }]),
    CompraPublica.countDocuments({ $or: [{ monto_adjudicado: null }, { monto_adjudicado: 0 }] }),
    CompraPublica.countDocuments({ producto_referencia_id: null })
  ]);
  res.json({
    colecciones: { compras_publicas: compras, precio_mercado: precios, usuarios },
    compras_por_origen: Object.fromEntries(porOrigen.map((o) => [o._id || 'sin_origen', o.total])),
    compras_por_estado: Object.fromEntries(porEstado.map((o) => [o._id || 'sin_estado', o.total])),
    compras_sin_monto: sinMonto,
    compras_sin_vinculo: sinVinculo
  });
}

module.exports = { salud, estado };
