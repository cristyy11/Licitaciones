const mongoose = require('mongoose');

/**
 * Colección: compras_publicas
 * Campos del esquema oficial:
 *   _id, usuario_id (ref Usuario), producto_referencia_id (ref PrecioMercado),
 *   titulo_licitacion, dependencia, descripcion_bienes, presupuesto_base,
 *   monto_adjudicado, estado, fecha_publicacion
 * Campos complementarios (opcionales, no rompen compatibilidad):
 *   cantidad, folio, id_externo, origen, fuente_url, tipo_procedimiento, reportes_ciudadanos
 */
const ESTADOS = ['Adjudicado', 'En Evaluación', 'Vigente', 'Cancelado', 'Desierto', 'Concluido'];

const compraPublicaSchema = new mongoose.Schema(
  {
    usuario_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', default: null },
    producto_referencia_id: { type: mongoose.Schema.Types.ObjectId, ref: 'PrecioMercado', default: null },

    titulo_licitacion: { type: String, required: [true, 'El título es obligatorio'], trim: true },
    dependencia: { type: String, required: [true, 'La dependencia es obligatoria'], trim: true },
    descripcion_bienes: { type: String, default: '', trim: true },

    // Pueden venir vacíos cuando la fuente externa (Postor) aún no publica montos
    presupuesto_base: { type: Number, min: 0, default: null },
    monto_adjudicado: { type: Number, min: 0, default: null },

    estado: { type: String, enum: ESTADOS, default: 'Adjudicado' },
    fecha_publicacion: { type: Date, default: Date.now },

    // ---- complementarios ----
    cantidad: { type: Number, min: 1, default: 1 },
    folio: { type: String, trim: true, default: null },
    id_externo: { type: String, trim: true, default: undefined },
    origen: { type: String, enum: ['manual', 'api_postor', 'archivo', 'sync', 'seed'], default: 'manual' },
    fuente_url: { type: String, trim: true, default: null },
    tipo_procedimiento: { type: String, trim: true, default: null },
    reportes_ciudadanos: { type: Number, default: 0, min: 0 }
  },
  { timestamps: true }
);

// Evita duplicados de registros importados de fuentes externas
compraPublicaSchema.index({ id_externo: 1 }, { unique: true, sparse: true });
compraPublicaSchema.index({ dependencia: 1, estado: 1 });
compraPublicaSchema.index({ fecha_publicacion: -1 });

compraPublicaSchema.statics.ESTADOS = ESTADOS;

module.exports = mongoose.model('CompraPublica', compraPublicaSchema, 'compras_publicas');
