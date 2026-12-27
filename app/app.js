const express = require("express");

const path = require("path");

const {
    engine
} = require("express-handlebars");

const pool = require(
    "./config/database"
);


// Application routes

const homeRoutes = require(
    "./routes/homeRoutes"
);

const regionalPerformanceRoutes = require(
    "./routes/regionalPerformanceRoutes"
);

const segmentDistributionRoutes = require(
    "./routes/segmentDistributionRoutes"
);

const siteDirectoryRoutes = require(
    "./routes/siteDirectoryRoutes"
);

const countryAnalysisRoutes = require(
    "./routes/countryAnalysisRoutes"
);

const rankingExplorerRoutes = require(
    "./routes/rankingExplorerRoutes"
);

const systemHistoryRoutes = require(
    "./routes/systemHistoryRoutes"
);

const comparisonRoutes = require(
    "./routes/comparisonRoutes"
);


// Initialize Express

const app = express();

const PORT = Number(
    process.env.PORT || 3000
);


// Configure Handlebars

app.engine(
    "hbs",

    engine({

        extname: ".hbs",

        defaultLayout: "main",

        layoutsDir: path.join(
            __dirname,
            "views",
            "layouts"
        ),

        partialsDir: path.join(
            __dirname,
            "views",
            "partials"
        )
    })
);


app.set(
    "view engine",
    "hbs"
);


app.set(
    "views",
    path.join(
        __dirname,
        "views"
    )
);


// Request parsing

app.use(
    express.urlencoded({
        extended: true
    })
);


app.use(
    express.json()
);


// Application static files

app.use(
    express.static(
        path.join(
            __dirname,
            "public"
        )
    )
);


// Bootstrap

app.use(
    "/vendor/bootstrap",

    express.static(
        path.join(
            __dirname,
            "node_modules/bootstrap/dist"
        )
    )
);


// Bootstrap Icons

app.use(
    "/vendor/bootstrap-icons",

    express.static(
        path.join(
            __dirname,
            "node_modules/bootstrap-icons/font"
        )
    )
);


// HTMX

app.use(
    "/vendor/htmx",

    express.static(
        path.join(
            __dirname,
            "node_modules/htmx.org/dist"
        )
    )
);


// Chart.js

app.use(
    "/vendor/chartjs",

    express.static(
        path.join(
            __dirname,
            "node_modules/chart.js/dist"
        )
    )
);


// Navigation state

app.use((req, res, next) => {

    const currentPath =
        req.path.replace(/\/+$/, "") || "/";

    res.locals.activeHome =
        currentPath === "/";

    res.locals.activeRegionalPerformance =
        currentPath === "/regional-performance";

    res.locals.activeSegmentDistribution =
        currentPath === "/segment-distribution";

    res.locals.activeSiteDirectory =
        currentPath === "/site-directory";

    res.locals.activeCountryAnalysis =
        currentPath === "/country-analysis";

    res.locals.activeRankings =
        currentPath === "/ranking-explorer";

    res.locals.activeHistory =
        currentPath === "/system-history";

    res.locals.activeCompare =
        currentPath === "/compare";

    next();
});


// Home Dashboard

app.use(
    "/",
    homeRoutes
);


// Regional Performance

app.use(
    "/regional-performance",
    regionalPerformanceRoutes
);


// Segment Distribution

app.use(
    "/segment-distribution",
    segmentDistributionRoutes
);


// Site Directory

app.use(
    "/site-directory",
    siteDirectoryRoutes
);


// Country Analysis

app.use(
    "/country-analysis",
    countryAnalysisRoutes
);


// Ranking Explorer

app.use(
    "/ranking-explorer",
    rankingExplorerRoutes
);


// System History

app.use(
    "/system-history",
    systemHistoryRoutes
);


// Supercomputer Comparison

app.use(
    "/compare",
    comparisonRoutes
);


// Application health

app.get("/health", async (req, res) => {

    try {

        await pool.query("SELECT 1");

        res.json({

            application: "TOP500 Explorer",

            server: "running",

            database: "connected"
        });

    } catch (error) {

        console.error(error.message);

        res.status(503).json({

            application: "TOP500 Explorer",

            server: "running",

            database: "disconnected"
        });
    }
});


// Unknown routes

app.use((req, res) => {

    res.status(404).send(
        "404 - Page not found"
    );
});


// Application errors

app.use((error, req, res, next) => {

    console.error(error);

    if (res.headersSent) {
        return next(error);
    }

    res.status(500).send(
        "Internal server error"
    );
});


// Start server

const server = app.listen(

    PORT,

    "0.0.0.0",

    async () => {

        console.log(
            "-----------------------------------"
        );

        console.log(
            "TOP500 Explorer"
        );

        console.log(
            `Website: http://localhost:${PORT}`
        );

        try {

            await pool.query("SELECT 1");

            console.log(
                "MySQL connection successful."
            );

        } catch (error) {

            console.error(
                "MySQL connection failed:",
                error.message
            );
        }

        console.log(
            "-----------------------------------"
        );
    }
);


// Close database connections during shutdown

function shutdown() {

    server.close(async () => {

        await pool.end();

        process.exit(0);
    });
}


process.on(
    "SIGINT",
    shutdown
);


process.on(
    "SIGTERM",
    shutdown
);