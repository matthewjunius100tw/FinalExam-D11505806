const express = require("express");

const router = express.Router();

const {
    showCountryAnalysis
} = require(
    "../controllers/countryAnalysisController"
);

// Country Analysis page.
router.get(
    "/",
    showCountryAnalysis
);

module.exports = router;