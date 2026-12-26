const express = require("express");

const router = express.Router();

const {
    showHistory
} = require(
    "../controllers/systemHistoryController"
);

// System History page.
router.get(
    "/",
    showHistory
);

module.exports = router;