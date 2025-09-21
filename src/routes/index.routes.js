const express = require('express');
const router = express.Router();

//middleware
const auth = require("../middlewares/auth");

//rutas
const routeExample = require("./example.routes");
const routeUser = require("./user.routes");
const routeAuth = require("./auth.routes");
const routeSync = require("./sync.routes");

//rutas no autenticadas
router.use('/auth', routeAuth);

//rutas autenticadas
router.use('/example', routeExample);
router.use('/user', routeUser);
router.use('/sync', auth, routeSync);

module.exports = router;