const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/user.controller");


router.get("/", ctrl.getUsers);
router.get("/me", ctrl.me);
router.get("/:id", ctrl.getUserById);
router.post("/", ctrl.createUser);
router.put("/:id", ctrl.updateUser);
router.delete("/:id", ctrl.deleteUser);
router.patch("/:id/activar", ctrl.toggleActivo);

module.exports = router;
