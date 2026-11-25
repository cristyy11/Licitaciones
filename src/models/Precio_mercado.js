const mongoose = require('mongoose');

const PrecioMercadoSchema = new mongoose.Schema({
  nombre_producto: {
    type: String,
    required: true
  },
  categoria: {
    type: String,
    default: 'General'
  },
  precio_promedio_mercado: {
    type: Number,
    required: true
  },
  unidad_medida: {
    type: String,
    required: true
  }
}, { timestamps: true });

module.exports = mongoose.model('PrecioMercado', PrecioMercadoSchema, 'precioMercado');