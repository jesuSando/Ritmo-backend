const express = require('express');
const router = express.Router();

//rutas
const routeExample = require("./example.routes");
const routeUser = require("./user.routes");

router.use('/example', routeExample);
router.use('/user', routeUser);

module.exports = router;