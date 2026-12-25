const segmentDistributionModel = require(
    "../models/segmentDistributionModel"
);

function getMonthName(month) {
    return Number(month) === 6
        ? "June"
        : "November";
}

function getPublicationLabel(item) {
    return (
        `${getMonthName(item.publication_month)} ` +
        `${item.publication_year}`
    );
}

function formatNumber(value) {
    return Number(value).toLocaleString("en-US");
}

function formatPercentage(value) {
    return Number(value).toFixed(1);
}

function formatChange(value) {
    if (value > 0) {
        return `+${value}`;
    }

    return String(value);
}

const segmentColors = {
    Academic: "#5078A8",
    Government: "#D99A32",
    Industry: "#1769AA",
    Others: "#94A3B8",
    Research: "#159A8C",
    Vendor: "#8066B2"
};

async function getSegmentDistributionPage(req, res) {
    try {
        const rankingLists =
            await segmentDistributionModel.getRankingLists();

        if (!rankingLists.length) {
            return res.status(503).send(
                "No ranking publications are available."
            );
        }

        // Select the latest publication by default.
        const requestedListId = req.query.list_id;

        const selectedIndex =
            requestedListId === undefined ||
                requestedListId === ""
                ? 0
                : rankingLists.findIndex(
                    item =>
                        String(item.list_id) === requestedListId
                );

        if (selectedIndex === -1) {
            return res.status(400).send(
                "Invalid ranking publication."
            );
        }

        const selectedList = rankingLists[selectedIndex];

        // Publications are ordered from newest to oldest.
        const previousList =
            rankingLists[selectedIndex + 1] || null;

        const [
            currentResults,
            previousResults
        ] = await Promise.all([
            segmentDistributionModel.getSegmentDistribution(
                selectedList.list_id
            ),

            previousList
                ? segmentDistributionModel.getSegmentDistribution(
                    previousList.list_id
                )
                : Promise.resolve([])
        ]);

        const previousMap = new Map(
            previousResults.map(item => [
                Number(item.segment_id),
                Number(item.total_systems)
            ])
        );

        const publications = rankingLists.map(item => ({
            listId: item.list_id,
            label: getPublicationLabel(item),

            selected:
                item.list_id === selectedList.list_id
        }));

        const publicationLabel =
            getPublicationLabel(selectedList);

        const previousPublicationLabel = previousList
            ? getPublicationLabel(previousList)
            : null;

        const totalSystems = currentResults.reduce(
            (sum, item) =>
                sum + Number(item.total_systems),
            0
        );

        const previousTotal = previousResults.reduce(
            (sum, item) =>
                sum + Number(item.total_systems),
            0
        );

        const segments = currentResults.map(
            (item, index) => {
                const currentCount =
                    Number(item.total_systems);

                const previousCount =
                    previousMap.get(
                        Number(item.segment_id)
                    ) || 0;

                const change =
                    currentCount - previousCount;

                return {
                    position: index + 1,

                    segmentId: item.segment_id,

                    name: item.segment_name,

                    count: currentCount,

                    formattedCount:
                        formatNumber(currentCount),

                    percentage:
                        formatPercentage(item.percentage),

                    color:
                        segmentColors[item.segment_name] ||
                        "#1769AA",

                    hasPrevious: Boolean(previousList),

                    previousCount:
                        formatNumber(previousCount),

                    change: previousList
                        ? formatChange(change)
                        : null,

                    positive:
                        Boolean(previousList) && change > 0,

                    negative:
                        Boolean(previousList) && change < 0,

                    unchanged:
                        Boolean(previousList) && change === 0
                };
            }
        );

        const leadingSegment = segments.length
            ? segments[0]
            : null;

        const chartData = {
            labels: segments.map(item => item.name),

            values: segments.map(item => item.count),

            percentages: segments.map(item =>
                Number(item.percentage)
            ),

            colors: segments.map(item => item.color)
        };

        const viewData = {
            title: "Segment Distribution",

            activeSegmentDistribution: true,

            publications,

            publicationLabel,

            previousPublicationLabel,

            hasPrevious: Boolean(previousList),

            hasResults: segments.length > 0,

            segments,

            chartData: JSON.stringify(chartData),

            summary: {
                totalSystems:
                    formatNumber(totalSystems),

                activeSegments:
                    segments.length,

                leadingSegment:
                    leadingSegment?.name || "N/A",

                leadingCount:
                    leadingSegment?.formattedCount || "0",

                leadingPercentage:
                    leadingSegment?.percentage || "0.0",

                previousTotal:
                    formatNumber(previousTotal),

                totalChange:
                    previousList
                        ? formatChange(
                            totalSystems - previousTotal
                        )
                        : null
            }
        };

        res.vary("HX-Request");

        if (
            req.get("HX-Request") === "true" &&
            req.get("HX-History-Restore-Request") !== "true"
        ) {
            return res.render(
                "partials/segment-distribution-results",
                {
                    ...viewData,
                    layout: false
                }
            );
        }

        return res.render(
            "segment-distribution",
            viewData
        );

    } catch (error) {
        console.error(
            "Segment distribution error:",
            error
        );

        return res.status(500).send(
            "Unable to retrieve segment distribution."
        );
    }
}

module.exports = {
    getSegmentDistributionPage
};