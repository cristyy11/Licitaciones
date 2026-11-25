const router = require('express').Router();
const ctrl = require('../controllers/auth.controller');
const { verificarToken, tokenOpcional } = require('../middlewares/auth');
const { asyncHandler, limitar } = require('../middlewares/errores');

// Máximo 10 intentos de login por minuto por IP (mitiga fuerza bruta)
router.post('/login', limitar({ max: 10, mensaje: 'Demasiados intentos de inicio de sesión. Espera un minuto.' }), asyncHandler(ctrl.login));
router.post('/register', limitar({ max: 5 }), tokenOpcional, asyncHandler(ctrl.register));
router.get('/perfil', verificarToken, asyncHandler(ctrl.perfil));

module.exports = router;
