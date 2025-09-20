const express = require('express');
const router = express.Router();

//middleware
const auth = require("../middlewares/auth");

//rutas
const routeExample = require("./example.routes");
const routeUser = require("./user.routes");
const routeAuth = require("./auth.routes");

//rutas no autenticadas
router.use('/auth', routeAuth);

//rutas autenticadas
router.use('/example', auth, routeExample);
router.use('/user', auth, routeUser);

module.exports = router;