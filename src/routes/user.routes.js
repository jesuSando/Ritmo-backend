const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/user.controller");
const rateLimit = require("express-rate-limit");
const auth = require("../middlewares/auth");

const deleteUser = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hora
    max: 1,                   // max 1 cuenta por IP por hora
    message: { message: "Demasiadas cuentas eliminadas. Intenta más tarde." },
    standardHeaders: true,
    legacyHeaders: false,
});

const updateUser = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hora
    max: 3,                   // max 1 cuenta por IP por hora
    message: { message: "Demasiados cambios. Intenta más tarde." },
    standardHeaders: true,
    legacyHeaders: false,
});


router.get("/", auth('admin'), ctrl.getUsers);
router.get("/me", auth('user', 'admin'),  ctrl.me);
router.get("/:id", auth('user', 'admin'), ctrl.getUserById);
router.put("/:id", auth('user', 'admin'), updateUser, ctrl.updateUser);
router.delete("/:id", auth('user', 'admin'), deleteUser, ctrl.deleteUser);
router.patch("/:id/activar", auth('user', 'admin'), updateUser, ctrl.toggleActivo);

module.exports = router;
