const express = require("express");

const regionalPerformanceController = require(
    "../controllers/regionalPerformanceController"
);

const router = express.Router();

router.get(
    "/",
    regionalPerformanceController.getRegionalPerformancePage
);

module.exports = router;