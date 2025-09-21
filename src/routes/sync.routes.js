const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/sync.controller");

router.post("/pull", ctrl.pull);
router.post("/push", ctrl.push);

module.exports = router;
