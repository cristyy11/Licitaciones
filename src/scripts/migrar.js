/** npm run migrar  -> copia datos de la versión 1 a las colecciones oficiales y asegura el admin. */
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const conectarDB = require('../../Config/db');
const { inicializarSistema } = require('./bootstrap');

(async () => {
  try {
    await conectarDB();
    await inicializarSistema();
    console.log('Migración terminada.');
  } catch (err) {
    console.error('Error en la migración:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
