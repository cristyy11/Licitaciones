const mongoose = require('mongoose');

const ComprasPublicasSchema = new mongoose.Schema({
  titulo_licitacion: {
    type: String,
    required: true
  },
  dependencia: {
    type: String,
    required: true
  },
  descripcion_bienes: {
    type: String,
    required: true
  },
  presupuesto_base: {
    type: Number,
    required: true
  },
  monto_adjudicado: {
    type: Number,
    required: true
  },
  estado: {
    type: String,
    default: 'Adjudicado'
  },
  fecha_publicacion: {
    type: Date,
    default: Date.now
  },
  precioMercadoId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PrecioMercado',
    required: false
  }
}, { timestamps: true });

module.exports = mongoose.model('ComprasPublicas', ComprasPublicasSchema, 'comprasPublicas');