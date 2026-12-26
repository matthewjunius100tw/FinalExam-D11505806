const model = require(
    "../models/systemHistoryModel"
);

// Convert database values into numbers.
// Preserve missing values as null.
function toNumber(value) {
    return value == null
        ? null
        : Number(value);
}

// Format numerical values.
function formatNumber(value) {
    return value == null
        ? "—"
        : Number(value).toLocaleString(
            "en-US"
        );
}

// Format publication dates.
const dateFormatter = new Intl.DateTimeFormat(
    "en-US",
    {
        month: "short",
        year: "numeric",
        timeZone: "UTC"
    }
);

function getPublicationLabel(item) {
    return dateFormatter.format(
        Date.UTC(
            item.publication_year,
            Number(item.publication_month) - 1,
            1
        )
    );
}

// Determine ranking movement.
function getMovement(previousRank, currentRank) {
    if (
        previousRank == null ||
        currentRank == null
    ) {
        return {
            movement: "—",
            tone: "text-secondary"
        };
    }

    const difference =
        previousRank - currentRank;

    if (difference > 0) {
        return {
            movement: "↑ " + difference,
            tone: "text-success"
        };
    }

    if (difference < 0) {
        return {
            movement:
                "↓ " + Math.abs(difference),

            tone: "text-danger"
        };
    }

    return {
        movement: "Same",
        tone: "text-secondary"
    };
}

// Display System History.
async function showHistory(req, res) {
    const rawSystemId =
        req.query.system_id ?? "";

    // Validate query parameter type.
    if (
        typeof rawSystemId !== "string" ||
        rawSystemId.length > 32
    ) {
        return res.status(400).send(
            "Provide a single System ID."
        );
    }

    const id = rawSystemId.trim();

    const view = {
        title: "System History",

        activeHistory: true,

        id
    };

    // Determine whether HTMX requires partial content.
    const partial =
        req.get("HX-Target") ===
        "history-results" &&
        req.get("HX-History-Restore-Request") !==
        "true";

    res.vary("HX-Target");

    res.vary("HX-History-Restore-Request");

    // Retrieve System IDs for the complete page.
    if (!partial) {
        view.systems =
            await model.getSystems();
    }

    // Render the complete page or results partial.
    const render = () => {
        if (partial) {
            return res.render(
                "partials/system-history-results",
                {
                    ...view,

                    layout: false
                }
            );
        }

        return res.render(
            "system-history",
            view
        );
    };

    // Initial selection state.
    if (!id) {
        return render();
    }

    // Validate six-digit System ID.
    if (!/^\d{6}$/.test(id)) {
        view.message =
            "Enter a six-digit System ID.";

        return render();
    }

    // Retrieve historical records.
    const records =
        await model.getHistory(id);

    // Prepare chronological timeline.
    const timeline = records.map(
        record => ({
            ...record,

            label:
                getPublicationLabel(record),

            rank:
                toNumber(record.rank_position)
        })
    );

    // Retrieve actual appearances.
    const appearances = timeline.filter(
        record => record.rank !== null
    );

    // Handle unavailable System IDs.
    if (!appearances.length) {
        view.message =
            "No published ranking was found for System ID " +
            id +
            ".";

        return render();
    }

    // First and latest recorded appearances.
    const first = appearances[0];

    const latest =
        appearances[appearances.length - 1];

    // Retrieve the earliest occurrence of the best rank.
    const best = appearances.reduce(
        (bestRecord, currentRecord) => {
            return currentRecord.rank < bestRecord.rank
                ? currentRecord
                : bestRecord;
        }
    );

    // Prepare publication history table.
    const rows = timeline.map(
        (record, index) => {
            const previousRank =
                timeline[index - 1]?.rank;

            const movement = getMovement(
                previousRank,
                record.rank
            );

            return {
                ...record,

                listed:
                    record.rank !== null,

                movement:
                    movement.movement,

                tone:
                    movement.tone,

                cores:
                    formatNumber(
                        record.total_cores
                    ),

                measured:
                    formatNumber(
                        record.rmax
                    ),

                peak:
                    formatNumber(
                        record.rpeak
                    )
            };
        }
    );

    // Prepare Chart.js data.
    const chartData = {
        labels: timeline.map(
            record => record.label
        ),

        ranks: timeline.map(
            record => record.rank
        ),

        measured: timeline.map(
            record => toNumber(record.rmax)
        ),

        peak: timeline.map(
            record => toNumber(record.rpeak)
        )
    };

    // Prepare final view data.
    Object.assign(
        view,
        {
            latest,

            best,

            first,

            count:
                appearances.length,

            total:
                timeline.length,

            rows:
                rows.reverse(),

            chart:
                JSON.stringify(chartData)
        }
    );

    return render();
}

module.exports = {
    showHistory
};