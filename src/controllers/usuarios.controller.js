const Usuario = require('../models/Usuario');

async function listar(_req, res) {
  res.json(await Usuario.find().sort({ createdAt: -1 }));
}

async function obtener(req, res) {
  const usuario = await Usuario.findById(req.params.id);
  if (!usuario) return res.status(404).json({ mensaje: 'Usuario no encontrado' });
  res.json(usuario);
}

/** PUT /api/usuarios/:id  (el password se re-hashea por el hook del modelo) */
async function actualizar(req, res) {
  const usuario = await Usuario.findById(req.params.id).select('+password');
  if (!usuario) return res.status(404).json({ mensaje: 'Usuario no encontrado' });
  for (const campo of ['nombre', 'correo', 'rol', 'tipo', 'activo', 'password']) {
    if (req.body[campo] !== undefined && req.body[campo] !== '') usuario[campo] = req.body[campo];
  }
  if (String(usuario._id) === String(req.usuario.id) && usuario.rol !== 'administrador') {
    return res.status(400).json({ mensaje: 'No puedes quitarte a ti mismo el rol de administrador.' });
  }
  await usuario.save();
  res.json({ mensaje: 'Usuario actualizado correctamente', usuario });
}

async function eliminar(req, res) {
  if (String(req.params.id) === String(req.usuario.id)) {
    return res.status(400).json({ mensaje: 'No puedes eliminar tu propia cuenta mientras estás en sesión.' });
  }
  const usuario = await Usuario.findByIdAndDelete(req.params.id);
  if (!usuario) return res.status(404).json({ mensaje: 'Usuario no encontrado' });
  res.json({ mensaje: 'Usuario eliminado correctamente' });
}

module.exports = { listar, obtener, actualizar, eliminar };
