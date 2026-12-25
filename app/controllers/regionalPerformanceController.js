const regionalPerformanceModel = require(
    "../models/regionalPerformanceModel"
);

function formatNumber(value) {
    return Number(value).toLocaleString("en-US");
}

function formatPerformance(value) {
    return Number(value).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function getMonthName(month) {
    return Number(month) === 6
        ? "June"
        : "November";
}

function getShortMonth(month) {
    return Number(month) === 6
        ? "Jun"
        : "Nov";
}

function getPublicationLabel(item) {
    return (
        `${getMonthName(item.publication_month)} ` +
        `${item.publication_year}`
    );
}

function cleanRegionName(name) {
    return name.replace(/\s*\(UN SDG\)\s*$/, "");
}

function findSelection(value, items, key) {
    if (
        value === undefined ||
        value === "" ||
        value === "all"
    ) {
        return null;
    }

    const item = items.find(
        row => String(row[key]) === value
    );

    if (!item) {
        throw new Error("INVALID_FILTER");
    }

    return item;
}

async function getRegionalPerformancePage(req, res) {
    try {
        const [
            rankingLists,
            regions
        ] = await Promise.all([
            regionalPerformanceModel.getRankingLists(),
            regionalPerformanceModel.getRegions()
        ]);

        const selectedList = findSelection(
            req.query.list_id,
            rankingLists,
            "list_id"
        );

        const selectedRegion = findSelection(
            req.query.region_id,
            regions,
            "region_id"
        );

        const sort = req.query.sort || "desc";

        if (!["asc", "desc"].includes(sort)) {
            return res.status(400).send(
                "Invalid sorting option."
            );
        }

        const listId = selectedList
            ? selectedList.list_id
            : null;

        const regionId = selectedRegion
            ? selectedRegion.region_id
            : null;

        const results =
            await regionalPerformanceModel
                .getRegionalPerformance({
                    listId,
                    regionId,
                    sort
                });

        const publications = rankingLists.map(item => ({
            listId: item.list_id,
            label: getPublicationLabel(item),
            selected: item.list_id === listId
        }));

        const regionOptions = regions.map(item => ({
            regionId: item.region_id,
            name: cleanRegionName(item.region_name),
            selected: item.region_id === regionId
        }));

        const publicationLabel = selectedList
            ? getPublicationLabel(selectedList)
            : "All Publications";

        const regionLabel = selectedRegion
            ? cleanRegionName(selectedRegion.region_name)
            : "All Regions";

        // Prepare ordered table results.
        let previousListId = null;
        let position = 0;

        const tableRows = results.map(item => {
            const newPublication =
                previousListId !== item.list_id;

            if (newPublication) {
                position = 0;
                previousListId = item.list_id;
            }

            position += 1;

            return {
                listId: item.list_id,

                publication:
                    getPublicationLabel(item),

                position,

                regionName:
                    cleanRegionName(item.region_name),

                totalSystems:
                    formatNumber(item.total_systems),

                averageRmax:
                    formatPerformance(item.average_rmax),

                minimumRmax:
                    formatPerformance(item.minimum_rmax),

                maximumRmax:
                    formatPerformance(item.maximum_rmax),

                newPublication
            };
        });

        const totalSystems = results.reduce(
            (sum, item) =>
                sum + Number(item.total_systems),
            0
        );

        const totalRegions = new Set(
            results.map(item => item.region_id)
        ).size;

        const totalPublications = new Set(
            results.map(item => item.list_id)
        ).size;

        // Compare regions within one publication.
        // When all publications are selected, use the latest
        // publication containing matching observations.
        const comparisonListId = results.length
            ? results[0].list_id
            : null;

        const comparisonRows = results.filter(
            item => item.list_id === comparisonListId
        );

        const comparisonPublication =
            comparisonRows.length
                ? getPublicationLabel(comparisonRows[0])
                : "";

        const comparisonChart = {
            labels: comparisonRows.map(item =>
                cleanRegionName(item.region_name)
            ),

            values: comparisonRows.map(item =>
                Number(item.average_rmax)
            ),

            counts: comparisonRows.map(item =>
                Number(item.total_systems)
            )
        };

        // Prepare historical regional performance data.
        const chronologicalLists = [...rankingLists]
            .reverse();

        const trendRegions = selectedRegion
            ? [selectedRegion]
            : regions;

        const trendMap = new Map();

        results.forEach(item => {
            const key =
                `${item.list_id}-${item.region_id}`;

            trendMap.set(
                key,
                Number(item.average_rmax)
            );
        });

        const trendChart = {
            labels: chronologicalLists.map(item =>
                `${getShortMonth(item.publication_month)} ` +
                `${String(item.publication_year).slice(-2)}`
            ),

            datasets: trendRegions.map(item => ({
                label: cleanRegionName(item.region_name),

                regionId: item.region_id,

                data: chronologicalLists.map(list => {
                    const key =
                        `${list.list_id}-${item.region_id}`;

                    return trendMap.has(key)
                        ? trendMap.get(key)
                        : null;
                })
            }))
        };

        const viewData = {
            title: "Regional Performance",

            activeRegionalPerformance: true,

            publications,
            regionOptions,

            allPublications: !selectedList,
            allRegions: !selectedRegion,

            sortAscending: sort === "asc",
            sortDescending: sort === "desc",

            publicationLabel,
            regionLabel,

            hasResults: results.length > 0,

            showTrend: !selectedList,

            comparisonPublication,

            comparisonChart:
                JSON.stringify(comparisonChart),

            trendChart:
                JSON.stringify(trendChart),

            tableRows,

            summary: {
                totalRecords:
                    formatNumber(results.length),

                totalSystems:
                    formatNumber(totalSystems),

                totalRegions:
                    formatNumber(totalRegions),

                totalPublications:
                    formatNumber(totalPublications)
            }
        };

        res.vary("HX-Request");

        if (
            req.get("HX-Request") === "true" &&
            req.get("HX-History-Restore-Request") !== "true"
        ) {
            return res.render(
                "partials/regional-performance-results",
                {
                    ...viewData,
                    layout: false
                }
            );
        }

        return res.render(
            "regional-performance",
            viewData
        );

    } catch (error) {
        if (error.message === "INVALID_FILTER") {
            return res.status(400).send(
                "Invalid publication or region."
            );
        }

        console.error(
            "Regional performance error:",
            error
        );

        return res.status(500).send(
            "Unable to retrieve regional performance."
        );
    }
}

module.exports = {
    getRegionalPerformancePage
};