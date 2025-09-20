const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/auth.controller");

router.post("/", ctrl.login);

module.exports = router;
