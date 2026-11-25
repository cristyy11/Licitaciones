/**
 * Tareas automáticas al iniciar el servidor:
 *  1. Migra (copia) datos de las colecciones de la versión 1 ("comprasPublicas", "precioMercado")
 *     a las colecciones oficiales ("compras_publicas", "precio_mercado") si estas están vacías.
 *  2. Hashea con bcrypt contraseñas antiguas guardadas en texto plano.
 *  3. Crea el administrador por defecto si no existe ningún administrador.
 */
const mongoose = require('mongoose');
const Usuario = require('../models/Usuario');
const bcrypt = require('bcryptjs');

const ADMIN_DEFAULT = {
  nombre: process.env.ADMIN_NOMBRE || 'Administrador CETI',
  correo: (process.env.ADMIN_EMAIL || 'admin@monitorjalisco.mx').toLowerCase(),
  password: process.env.ADMIN_PASSWORD || 'Admin2026!'
};

async function existeColeccion(nombre) {
  const cols = await mongoose.connection.db.listCollections({ name: nombre }).toArray();
  return cols.length > 0;
}

async function migrarColeccion(origen, destino, transformar = (d) => d) {
  const db = mongoose.connection.db;
  if (!(await existeColeccion(origen))) return 0;
  const yaHay = await db.collection(destino).countDocuments();
  if (yaHay > 0) return 0;
  const docs = await db.collection(origen).find().toArray();
  if (!docs.length) return 0;
  await db.collection(destino).insertMany(docs.map(transformar), { ordered: false });
  return docs.length;
}

async function migrarVersion1() {
  const precios = await migrarColeccion('precioMercado', 'precio_mercado', (d) => ({
    ...d,
    fecha_actualizacion: d.fecha_actualizacion || d.updatedAt || new Date()
  }));
  const compras = await migrarColeccion('comprasPublicas', 'compras_publicas', (d) => {
    const { precioMercadoId, ...resto } = d;
    return {
      ...resto,
      producto_referencia_id: d.producto_referencia_id || precioMercadoId || null,
      usuario_id: d.usuario_id || null,
      cantidad: d.cantidad || 1,
      origen: d.origen || 'manual',
      reportes_ciudadanos: d.reportes_ciudadanos || 0
    };
  });
  if (precios || compras) {
    console.log(`[migración] Copiados ${precios} precios y ${compras} compras de la versión 1 (las colecciones originales no se borran).`);
  }
}

async function rehashearPasswords() {
  const db = mongoose.connection.db;
  const usuarios = await db.collection('usuarios').find({}, { projection: { password: 1, tipo: 1 } }).toArray();
  let n = 0;
  for (const u of usuarios) {
    const cambios = {};
    if (u.password && !Usuario.esHash(u.password)) cambios.password = await bcrypt.hash(String(u.password), 10);
    if (!u.tipo) cambios.tipo = 'ciudadano';
    if (Object.keys(cambios).length) {
      await db.collection('usuarios').updateOne({ _id: u._id }, { $set: cambios });
      if (cambios.password) n++;
    }
  }
  if (n) console.log(`[seguridad] ${n} contraseña(s) en texto plano fueron convertidas a hash bcrypt.`);
}

async function asegurarAdmin() {
  const hayAdmin = await Usuario.exists({ rol: 'administrador' });
  if (hayAdmin) return;
  await Usuario.create({ ...ADMIN_DEFAULT, rol: 'administrador', tipo: 'interno' });
  console.log('──────────────────────────────────────────────');
  console.log(' Administrador por defecto creado');
  console.log(`   correo:     ${ADMIN_DEFAULT.correo}`);
  console.log(`   contraseña: ${ADMIN_DEFAULT.password}`);
  console.log(' Cámbiala desde el panel o con ADMIN_PASSWORD en .env');
  console.log('──────────────────────────────────────────────');
}

async function inicializarSistema() {
  if (!process.env.JWT_SECRET) {
    console.warn('[aviso] JWT_SECRET no está definido en .env; se usa una clave de desarrollo. Defínelo antes de publicar.');
  }
  await migrarVersion1();
  await rehashearPasswords();
  await asegurarAdmin();
  // Sincroniza índices (incluye el índice único de id_externo)
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes().catch(() => null)));
}

module.exports = { inicializarSistema, ADMIN_DEFAULT };
