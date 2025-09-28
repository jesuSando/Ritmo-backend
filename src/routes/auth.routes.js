const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");
const ctrl = require("../controllers/auth.controller");


const loginLimiter = rateLimit({
    windowMs: 10 * 60 * 1000, // 10 minutos
    max: 6,                   // max 6 intentos
    message: { message: "Demasiados intentos fallidos. Intenta más tarde." },
    standardHeaders: true,
    legacyHeaders: false,
});

const createAccountLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hora
    max: 5,                   // max 5 cuentas por IP por hora
    message: { message: "Demasiadas cuentas creadas. Intenta más tarde." },
    standardHeaders: true,
    legacyHeaders: false,
});

router.post("/login", loginLimiter, ctrl.login);
router.post("/register", createAccountLimiter, ctrl.register);

module.exports = router;
