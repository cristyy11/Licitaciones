require('dotenv').config({ quiet: true });
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const conectarDB = require('../Config/db');
const { inicializarSistema } = require('./scripts/bootstrap');
const { noEncontrado, manejadorErrores } = require('./middlewares/errores');

const rutasAuth = require('./routes/auth.routes');
const rutasCompras = require('./routes/compras.routes');
const rutasPrecios = require('./routes/precios.routes');
const rutasUsuarios = require('./routes/usuarios.routes');
const rutasSistema = require('./routes/sistema.routes');

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(cors({ origin: process.env.CORS_ORIGIN || true, exposedHeaders: ['Content-Disposition', 'X-Total-Registros'] }));
app.use(express.json({ limit: '5mb' }));

// ------------------------------- API REST
app.use('/api/auth', rutasAuth);
app.use('/api/compras_publicas', rutasCompras);
app.use('/api/precios_mercado', rutasPrecios);
app.use('/api/precio_mercado', rutasPrecios); // alias con el nombre de la colección
app.use('/api/usuarios', rutasUsuarios);
app.use('/api/sistema', rutasSistema);
app.use('/api', noEncontrado);

// ------------------------------- Frontend React (compilado con `npm run build`)
const DIST = path.join(__dirname, '../client/dist');
if (fs.existsSync(path.join(DIST, 'index.html'))) {
  app.use(express.static(DIST));
  // Cualquier ruta que no sea de la API la resuelve React Router (/, /admin, ...)
  app.get('/{*ruta}', (_req, res) => res.sendFile(path.join(DIST, 'index.html')));
} else {
  app.get('/', (_req, res) =>
    res.type('html').send(
      '<h1 style="font-family:monospace">API del Monitor Ciudadano activa.</h1><p style="font-family:monospace">Compila el frontend con <code>npm run build</code> o usa <code>npm run dev</code> y abre http://localhost:5173</p>'
    )
  );
}

app.use(manejadorErrores);

const PORT = process.env.PORT || 3001;

async function arrancar() {
  try {
    await conectarDB();
    await inicializarSistema();
  } catch (err) {
    console.error('No se pudo conectar a MongoDB:', err.message);
    process.exit(1);
  }
  app.listen(PORT, () => console.log(`Servidor ejecutándose en http://localhost:${PORT}`));
}

if (require.main === module) arrancar();

module.exports = app;
