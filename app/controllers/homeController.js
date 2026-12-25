const homeModel = require("../models/homeModel");

function formatNumber(value) {
    return Number(value).toLocaleString("en-US");
}

function formatDecimal(value, digits = 2) {
    return Number(value).toLocaleString("en-US", {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits
    });
}

function getMonthName(month) {
    return Number(month) === 6 ? "June" : "November";
}

function getShortMonth(month) {
    return Number(month) === 6 ? "Jun" : "Nov";
}

async function getHomePage(req, res) {
    try {
        const rankingLists =
            await homeModel.getRankingLists();

        if (!rankingLists.length) {
            return res.status(503).send(
                "No ranking publications are available."
            );
        }

        const requestedListId = req.query.list_id;

        const selectedList = requestedListId === undefined
            ? rankingLists[0]
            : rankingLists.find(
                item => String(item.list_id) === requestedListId
            );

        if (!selectedList) {
            return res.status(400).send(
                "Invalid ranking publication."
            );
        }

        const listId = selectedList.list_id;

        const [
            summary,
            performanceTrend,
            segmentDistribution,
            leadingCountries,
            topSystems
        ] = await Promise.all([
            homeModel.getDashboardSummary(listId),

            homeModel.getPerformanceTrend(
                selectedList.publication_year,
                selectedList.publication_month
            ),

            homeModel.getSegmentDistribution(listId),

            homeModel.getLeadingCountries(listId),

            homeModel.getTopSystems(listId)
        ]);

        const publicationLabel =
            `${getMonthName(selectedList.publication_month)} ` +
            `${selectedList.publication_year}`;

        const publications = rankingLists.map(item => ({
            listId: item.list_id,

            label:
                `${getMonthName(item.publication_month)} ` +
                `${item.publication_year}`,

            selected: item.list_id === listId
        }));

        const performanceChart = {
            labels: performanceTrend.map(item =>
                `${getShortMonth(item.publication_month)} ` +
                `${String(item.publication_year).slice(-2)}`
            ),

            rmax: performanceTrend.map(item =>
                Number(item.total_rmax) / 1000000000
            ),

            rpeak: performanceTrend.map(item =>
                Number(item.total_rpeak) / 1000000000
            )
        };

        const segmentColors = {
            Academic: "#5078A8",
            Government: "#D99A32",
            Industry: "#1769AA",
            Others: "#94A3B8",
            Research: "#159A8C",
            Vendor: "#8066B2"
        };

        const segments = segmentDistribution.map(item => ({
            name: item.segment_name,

            count: Number(item.total_systems),

            percentage: formatDecimal(
                Number(item.total_systems) /
                Number(summary.total_systems) * 100,
                1
            ),

            color:
                segmentColors[item.segment_name] ||
                "#94A3B8"
        }));

        const segmentChart = {
            labels: segments.map(item => item.name),
            values: segments.map(item => item.count),
            colors: segments.map(item => item.color)
        };

        const countryChart = {
            labels: leadingCountries.map(
                item => item.country_name
            ),

            values: leadingCountries.map(
                item => Number(item.total_systems)
            )
        };

        const systems = topSystems.map(item => ({
            rank: item.rank_position,
            systemId: item.system_id,
            manufacturer: item.manufacturer_name,
            country: item.country_name,
            description: item.computer_description,
            site: item.site_name,

            rmax: formatDecimal(
                Number(item.rmax) / 1000000
            )
        }));

        const viewData = {
            title: "Dashboard",
            publications,
            publicationLabel,

            summary: {
                systems: formatNumber(summary.total_systems),
                countries: formatNumber(summary.total_countries),
                sites: formatNumber(summary.total_sites),

                rmax: formatDecimal(
                    Number(summary.total_rmax) / 1000000000
                ),

                cores: formatNumber(summary.total_cores)
            },

            performanceChart: JSON.stringify(performanceChart),
            segmentChart: JSON.stringify(segmentChart),
            countryChart: JSON.stringify(countryChart),

            segments,
            systems
        };

        res.vary("HX-Request");

        if (
            req.get("HX-Request") === "true" &&
            req.get("HX-History-Restore-Request") !== "true"
        ) {
            return res.render("partials/dashboard-content", {
                ...viewData,
                layout: false
            });
        }

        return res.render("index", viewData);

    } catch (error) {
        console.error("Dashboard error:", error);

        return res.status(500).send(
            "Unable to retrieve dashboard information."
        );
    }
}

module.exports = {
    getHomePage
};