const express = require("express");

const router = express.Router();

const {
    showRankings
} = require(
    "../controllers/rankingExplorerController"
);

// Ranking Explorer page.
router.get(
    "/",
    showRankings
);

module.exports = router;