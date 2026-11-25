const Usuario = require('../models/Usuario');
const { firmarToken } = require('../middlewares/auth');

const publico = (u) => ({ _id: u._id, nombre: u.nombre, correo: u.correo, rol: u.rol, tipo: u.tipo });

/** POST /api/auth/login  { correo, password } */
async function login(req, res) {
  const { correo, password } = req.body || {};
  if (!correo || !password) return res.status(400).json({ mensaje: 'Correo y contraseña son obligatorios.' });

  const usuario = await Usuario.findOne({ correo: String(correo).toLowerCase().trim() }).select('+password');
  // Mensaje genérico para no revelar si el correo existe
  if (!usuario || !usuario.activo || !(await usuario.compararPassword(password))) {
    return res.status(401).json({ mensaje: 'Credenciales incorrectas.' });
  }
  res.json({ mensaje: 'Inicio de sesión correcto', token: firmarToken(usuario), usuario: publico(usuario) });
}

/**
 * POST /api/auth/register  { nombre, correo, password, tipo? , rol? }
 * - Cualquier persona puede registrarse con rol "usuario".
 * - Solo un administrador autenticado puede crear otro "administrador".
 */
async function register(req, res) {
  const { nombre, correo, password, tipo, rol } = req.body || {};
  if (!nombre || !correo || !password) return res.status(400).json({ mensaje: 'Nombre, correo y contraseña son obligatorios.' });
  if (String(password).length < 8) return res.status(400).json({ mensaje: 'La contraseña debe tener al menos 8 caracteres.' });

  const existe = await Usuario.exists({ correo: String(correo).toLowerCase().trim() });
  if (existe) return res.status(409).json({ mensaje: 'Ya existe una cuenta con ese correo.' });

  const puedeCrearAdmin = req.usuario && req.usuario.rol === 'administrador';
  const usuario = await Usuario.create({
    nombre,
    correo,
    password,
    rol: puedeCrearAdmin && rol === 'administrador' ? 'administrador' : 'usuario',
    tipo: tipo || (puedeCrearAdmin && rol === 'administrador' ? 'interno' : 'ciudadano')
  });
  res.status(201).json({ mensaje: 'Cuenta creada correctamente', token: firmarToken(usuario), usuario: publico(usuario) });
}

/** GET /api/auth/perfil  (requiere token) */
async function perfil(req, res) {
  res.json({ usuario: req.usuario });
}

module.exports = { login, register, perfil };
