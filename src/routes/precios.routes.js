const router = require('express').Router();
const ctrl = require('../controllers/precios.controller');
const { verificarToken, esAdmin } = require('../middlewares/auth');
const { asyncHandler } = require('../middlewares/errores');

// Consulta pública
router.get('/', asyncHandler(ctrl.listar));
router.get('/:id', asyncHandler(ctrl.obtener));

// CRUD protegido (RF05)
router.post('/', verificarToken, esAdmin, asyncHandler(ctrl.crear));
router.put('/:id', verificarToken, esAdmin, asyncHandler(ctrl.actualizar));
router.delete('/:id', verificarToken, esAdmin, asyncHandler(ctrl.eliminar));

module.exports = router;
