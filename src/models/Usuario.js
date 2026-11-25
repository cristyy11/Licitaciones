const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/**
 * Colección: usuarios
 * Campos del esquema oficial: _id, nombre, correo, password (hash bcrypt), rol, tipo
 */
const usuarioSchema = new mongoose.Schema(
  {
    nombre: { type: String, required: [true, 'El nombre es obligatorio'], trim: true },
    correo: {
      type: String,
      required: [true, 'El correo es obligatorio'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Correo no válido']
    },
    password: { type: String, required: true, minlength: 6, select: false },
    rol: { type: String, enum: ['usuario', 'administrador'], default: 'usuario' },
    tipo: { type: String, default: 'ciudadano', trim: true }, // ciudadano | interno | auditor ...
    activo: { type: Boolean, default: true }
  },
  { timestamps: true }
);

const ES_HASH = /^\$2[aby]\$\d{2}\$/;

// Hashea la contraseña antes de guardar (solo si cambió y aún no es hash)
usuarioSchema.pre('save', async function () {
  if (!this.isModified('password') || ES_HASH.test(this.password)) return;
  this.password = await bcrypt.hash(this.password, 10);
});

usuarioSchema.methods.compararPassword = function (passwordPlano) {
  return bcrypt.compare(passwordPlano, this.password);
};

usuarioSchema.statics.esHash = (valor) => ES_HASH.test(String(valor || ''));

usuarioSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('Usuario', usuarioSchema, 'usuarios');
