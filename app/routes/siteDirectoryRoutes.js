const express = require("express");

const siteDirectoryController = require(
    "../controllers/siteDirectoryController"
);

const router = express.Router();

router.get(
    "/",
    siteDirectoryController.getSiteDirectoryPage
);

module.exports = router;