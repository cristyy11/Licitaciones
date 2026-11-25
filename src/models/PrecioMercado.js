const mongoose = require('mongoose');

/**
 * Colección: precio_mercado
 * Campos: _id, nombre_producto, categoria, precio_promedio_mercado, unidad_medida, fecha_actualizacion
 */
const precioMercadoSchema = new mongoose.Schema(
  {
    nombre_producto: { type: String, required: [true, 'El nombre del producto es obligatorio'], trim: true },
    categoria: { type: String, default: 'General', trim: true },
    precio_promedio_mercado: {
      type: Number,
      required: [true, 'El precio promedio es obligatorio'],
      min: [0.01, 'El precio debe ser mayor a 0']
    },
    unidad_medida: { type: String, required: [true, 'La unidad de medida es obligatoria'], trim: true },
    fecha_actualizacion: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

precioMercadoSchema.index({ nombre_producto: 1 });

// Cada vez que se modifica el precio se renueva la fecha de actualización
precioMercadoSchema.pre('save', function () {
  if (this.isModified('precio_promedio_mercado') || this.isNew) this.fecha_actualizacion = new Date();
});

module.exports = mongoose.model('PrecioMercado', precioMercadoSchema, 'precio_mercado');
