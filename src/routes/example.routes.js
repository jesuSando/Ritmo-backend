const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/example.controller");


router.get("/", ctrl.hello);

module.exports = router;
