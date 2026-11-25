const router = require('express').Router();
const ctrl = require('../controllers/usuarios.controller');
const { verificarToken, esAdmin } = require('../middlewares/auth');
const { asyncHandler } = require('../middlewares/errores');

// Toda la gestión de usuarios es exclusiva del administrador
router.use(verificarToken, esAdmin);
router.get('/', asyncHandler(ctrl.listar));
router.get('/:id', asyncHandler(ctrl.obtener));
router.put('/:id', asyncHandler(ctrl.actualizar));
router.delete('/:id', asyncHandler(ctrl.eliminar));

module.exports = router;
