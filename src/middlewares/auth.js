const jwt = require('jsonwebtoken');
const Usuario = require('../models/Usuario');

const JWT_SECRET = () => process.env.JWT_SECRET || 'cambia-esta-clave-en-el-archivo-env';

/**
 * verificarToken: exige encabezado "Authorization: Bearer <token>".
 * Si el token es válido y el usuario sigue activo, deja los datos en req.usuario.
 */
async function verificarToken(req, res, next) {
  const encabezado = req.headers.authorization || '';
  const [esquema, token] = encabezado.split(' ');
  if (esquema !== 'Bearer' || !token) {
    return res.status(401).json({ mensaje: 'Acceso denegado: inicia sesión para continuar.' });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET());
    const usuario = await Usuario.findById(payload.id);
    if (!usuario || !usuario.activo) {
      return res.status(401).json({ mensaje: 'La sesión ya no es válida.' });
    }
    req.usuario = { id: usuario._id, nombre: usuario.nombre, correo: usuario.correo, rol: usuario.rol, tipo: usuario.tipo };
    next();
  } catch (err) {
    const mensaje = err.name === 'TokenExpiredError' ? 'Tu sesión expiró, vuelve a iniciar sesión.' : 'Token inválido.';
    return res.status(401).json({ mensaje });
  }
}

/** esAdmin: debe ejecutarse después de verificarToken. */
function esAdmin(req, res, next) {
  if (!req.usuario || req.usuario.rol !== 'administrador') {
    return res.status(403).json({ mensaje: 'Solo un administrador puede realizar esta acción.' });
  }
  next();
}

/** Lee el token si existe, sin bloquear la petición (útil para /register). */
async function tokenOpcional(req, _res, next) {
  const [esquema, token] = (req.headers.authorization || '').split(' ');
  if (esquema === 'Bearer' && token) {
    try {
      const payload = jwt.verify(token, JWT_SECRET());
      const usuario = await Usuario.findById(payload.id);
      if (usuario && usuario.activo) req.usuario = { id: usuario._id, rol: usuario.rol };
    } catch {
      /* se ignora: el endpoint sigue siendo público */
    }
  }
  next();
}

function firmarToken(usuario) {
  return jwt.sign({ id: usuario._id, rol: usuario.rol, nombre: usuario.nombre }, JWT_SECRET(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h'
  });
}

module.exports = { verificarToken, esAdmin, tokenOpcional, firmarToken };
