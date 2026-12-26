const model = require(
    "../models/rankingExplorerModel"
);

// Format numerical values.
function formatNumber(value) {
    if (value === null || value === undefined) {
        return "—";
    }

    return Number(value).toLocaleString(
        "en-US",
        {
            maximumFractionDigits: 3
        }
    );
}

// Generate a readable publication label.
function getPublicationLabel(item) {
    return new Date(
        Date.UTC(
            item.publication_year,
            Number(item.publication_month) - 1,
            1
        )
    ).toLocaleDateString(
        "en-US",
        {
            month: "long",
            year: "numeric",
            timeZone: "UTC"
        }
    );
}

// Validate ranking boundaries.
function isValidRank(value) {
    return (
        /^\d{1,3}$/.test(value) &&
        Number(value) >= 1 &&
        Number(value) <= 500
    );
}

// Generate numbered pagination.
function createPagination(
    currentPage,
    totalPages,
    createPageUrl
) {
    const pageNumbers = new Set([
        1,
        totalPages
    ]);

    for (
        let page = currentPage - 2;
        page <= currentPage + 2;
        page++
    ) {
        if (
            page >= 1 &&
            page <= totalPages
        ) {
            pageNumbers.add(page);
        }
    }

    const sortedPages = [...pageNumbers]
        .sort((a, b) => a - b);

    const pages = [];

    let previousPage = 0;

    sortedPages.forEach(page => {
        if (page - previousPage > 1) {
            pages.push({
                ellipsis: true
            });
        }

        pages.push({
            number: page,

            active:
                page === currentPage,

            url:
                createPageUrl(page)
        });

        previousPage = page;
    });

    return pages;
}

// Display Ranking Explorer.
async function showRankings(req, res) {
    const {
        list_id = "",
        min: requestedMin = "",
        max: requestedMax = "",
        limit = "25",
        page = "1"
    } = req.query;

    // Default rank boundaries.
    const min = requestedMin === ""
        ? "1"
        : requestedMin;

    const max = requestedMax === ""
        ? "500"
        : requestedMax;

    const allowedLimits = [
        10,
        25,
        50,
        100
    ];

    // Validate query parameter types.
    const parameters = [
        list_id,
        min,
        max,
        limit,
        page
    ];

    if (
        !parameters.every(
            value => typeof value === "string"
        ) ||
        !allowedLimits.map(String).includes(limit) ||
        !/^[1-9]\d{0,2}$/.test(page)
    ) {
        return res.status(400).send(
            "Invalid ranking filters."
        );
    }

    // Retrieve ranking publications.
    const lists =
        await model.getRankingLists();

    const options = lists.map(
        item => ({
            id: item.list_id,

            selected:
                String(item.list_id) === list_id,

            label:
                getPublicationLabel(item)
        })
    );

    const selected = options.find(
        item => item.selected
    );

    // Prepare initial view.
    const view = {
        title: "Ranking Explorer",

        options,

        min,

        max,

        sizes: allowedLimits.map(
            value => ({
                n: value,

                selected:
                    value === Number(limit)
            })
        )
    };

    // Render current page state.
    const render = () => {
        return res.render(
            "ranking-explorer",
            view
        );
    };

    // Display validation warnings.
    const warn = message => {
        view.warning = message;

        return render();
    };

    if (!lists.length) {
        return warn(
            "No ranking publications are available."
        );
    }

    if (list_id && !selected) {
        return warn(
            "Choose an available publication."
        );
    }

    // Validate minimum and maximum ranks.
    if (
        !isValidRank(min) ||
        !isValidRank(max)
    ) {
        return warn(
            "Use whole ranks from 1 to 500."
        );
    }

    if (Number(min) > Number(max)) {
        return warn(
            "Minimum rank cannot exceed maximum rank."
        );
    }

    // Wait until a publication is selected.
    if (!selected) {
        return render();
    }

    // Retrieve matching ranking records.
    const rows = await model.getRankings(
        selected.id,
        Number(min),
        Number(max)
    );

    const totalResults = rows.length;

    const pageSize = Number(limit);

    const totalPages = Math.max(
        1,
        Math.ceil(
            totalResults / pageSize
        )
    );

    const currentPage = Math.min(
        Number(page),
        totalPages
    );

    const offset =
        (currentPage - 1) * pageSize;

    // Generate pagination URLs.
    const createPageUrl = pageNumber => {
        const params = new URLSearchParams({
            list_id,
            min,
            max,
            limit,

            page: String(pageNumber)
        });

        return (
            "/ranking-explorer?" +
            params.toString()
        );
    };

    // Generate visible page numbers.
    const pages = createPagination(
        currentPage,
        totalPages,
        createPageUrl
    );

    // Format ranking records.
    const formattedRows = rows
        .slice(
            offset,
            offset + pageSize
        )
        .map(
            row => ({
                ...row,

                cores:
                    formatNumber(
                        row.total_cores
                    ),

                rmax:
                    formatNumber(
                        row.rmax
                    ),

                rpeak:
                    formatNumber(
                        row.rpeak
                    )
            })
        );

    // Prepare results and pagination.
    Object.assign(
        view,
        {
            ready: true,

            publication:
                selected.label,

            total:
                totalResults,

            rows:
                formattedRows,

            pagination: {
                currentPage,

                totalPages,

                showPagination:
                    totalPages > 1,

                start:
                    totalResults > 0
                        ? offset + 1
                        : 0,

                end:
                    Math.min(
                        offset + pageSize,
                        totalResults
                    ),

                pages,

                hasPrevious:
                    currentPage > 1,

                hasNext:
                    currentPage < totalPages,

                previousUrl:
                    createPageUrl(
                        Math.max(
                            1,
                            currentPage - 1
                        )
                    ),

                nextUrl:
                    createPageUrl(
                        Math.min(
                            totalPages,
                            currentPage + 1
                        )
                    )
            }
        }
    );

    return render();
}

module.exports = {
    showRankings
};