/** Envuelve controladores async para mandar los errores al manejador central. */
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/** Limitador muy simple en memoria (por IP) para endpoints públicos sensibles. */
function limitar({ ventanaMs = 60_000, max = 10, mensaje = 'Demasiadas solicitudes, intenta más tarde.' } = {}) {
  const registros = new Map();
  return (req, res, next) => {
    const ahora = Date.now();
    const ip = req.ip || req.socket.remoteAddress || 'desconocida';
    const lista = (registros.get(ip) || []).filter((t) => ahora - t < ventanaMs);
    if (lista.length >= max) return res.status(429).json({ mensaje });
    lista.push(ahora);
    registros.set(ip, lista);
    next();
  };
}

function noEncontrado(req, res) {
  res.status(404).json({ mensaje: `Ruta no encontrada: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
function manejadorErrores(err, req, res, _next) {
  if (err.name === 'ValidationError') {
    const detalles = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ mensaje: 'Datos inválidos', detalles });
  }
  if (err.name === 'CastError') return res.status(400).json({ mensaje: `Identificador no válido: ${err.value}` });
  if (err.code === 11000) return res.status(409).json({ mensaje: 'Registro duplicado', campos: err.keyValue });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ mensaje: 'El cuerpo de la petición no es JSON válido' });
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ mensaje: 'El archivo supera el límite de 5 MB' });

  console.error('[error]', err);
  res.status(err.status || 500).json({ mensaje: err.publico ? err.message : 'Error interno del servidor' });
}

module.exports = { asyncHandler, limitar, noEncontrado, manejadorErrores };
