const router = require('express').Router();
const ctrl = require('../controllers/sistema.controller');
const { verificarToken, esAdmin } = require('../middlewares/auth');
const { asyncHandler } = require('../middlewares/errores');

router.get('/salud', ctrl.salud);
router.get('/estado', verificarToken, esAdmin, asyncHandler(ctrl.estado));

module.exports = router;
