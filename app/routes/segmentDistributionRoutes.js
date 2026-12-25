const express = require("express");

const segmentDistributionController = require(
    "../controllers/segmentDistributionController"
);

const router = express.Router();

router.get(
    "/",
    segmentDistributionController.getSegmentDistributionPage
);

module.exports = router;