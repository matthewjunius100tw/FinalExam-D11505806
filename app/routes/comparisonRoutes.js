const express = require("express");

const router = express.Router();

const comparisonController = require(
    "../controllers/comparisonController"
);


// Supercomputer comparison
router.get(
    "/",
    comparisonController
);


module.exports = router;