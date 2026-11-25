const router = require('express').Router();
const multer = require('multer');
const ctrl = require('../controllers/compras.controller');
const { verificarToken, esAdmin } = require('../middlewares/auth');
const { asyncHandler, limitar } = require('../middlewares/errores');

const subir = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, /\.(json|csv)$/i.test(file.originalname))
});
const admin = [verificarToken, esAdmin];

// ---------- Públicas (RNF01: consulta abierta, sin login) ----------
router.get('/', asyncHandler(ctrl.listar));
router.get('/exportar/csv', asyncHandler(ctrl.exportarCSV));
router.get('/dependencias', asyncHandler(ctrl.dependencias));
router.get('/:id/comparar', asyncHandler(ctrl.comparar));
router.post('/:id/reportar', limitar({ max: 5, mensaje: 'Ya registraste varios reportes, intenta más tarde.' }), asyncHandler(ctrl.reportar));
router.get('/:id', asyncHandler(ctrl.obtener));

// ---------- Administrador (RF06) ----------
router.post('/importar-api', ...admin, asyncHandler(ctrl.importarAPI));
router.post('/importar-archivo', ...admin, subir.single('archivo'), asyncHandler(ctrl.importarArchivo));
router.post('/sync', ...admin, asyncHandler(ctrl.sincronizar));
router.post('/revincular', ...admin, asyncHandler(ctrl.revincular));
router.delete('/depurar', ...admin, asyncHandler(ctrl.depurar));
router.post('/', ...admin, asyncHandler(ctrl.crear));
router.put('/:id', ...admin, asyncHandler(ctrl.actualizar));
router.delete('/:id', ...admin, asyncHandler(ctrl.eliminar));

module.exports = router;
