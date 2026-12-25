const siteDirectoryModel = require(
    "../models/siteDirectoryModel"
);

function formatNumber(value) {
    return Number(value).toLocaleString("en-US");
}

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

const segmentClasses = {
    Academic: "site-academic",
    Government: "site-government",
    Industry: "site-industry",
    Others: "site-others",
    Research: "site-research",
    Vendor: "site-vendor"
};

function normalizeText(value) {
    return String(value)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
}

function createPageUrl(countryId, search, limit, page) {
    const params = new URLSearchParams();

    params.set("country_id", countryId);

    if (search) {
        params.set("search", search);
    }

    params.set("limit", limit);
    params.set("page", page);

    return `/site-directory?${params.toString()}`;
}

function createPagination(
    currentPage,
    totalPages,
    countryId,
    search,
    limit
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
        if (page >= 1 && page <= totalPages) {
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

            active: page === currentPage,

            url: createPageUrl(
                countryId,
                search,
                limit,
                page
            )
        });

        previousPage = page;
    });

    return pages;
}

async function getSiteDirectoryPage(req, res) {
    try {
        const countries =
            await siteDirectoryModel.getCountries();

        if (!countries.length) {
            return res.status(503).send(
                "No countries are available."
            );
        }

        const parameters = [
            req.query.country_id,
            req.query.search,
            req.query.limit,
            req.query.page
        ];

        if (
            parameters.some(value =>
                value !== undefined &&
                typeof value !== "string"
            )
        ) {
            return res.status(400).send(
                "Invalid directory parameters."
            );
        }

        const requestedCountryId =
            req.query.country_id || "";

        const selectedCountry = requestedCountryId
            ? countries.find(
                country =>
                    String(country.country_id) ===
                    requestedCountryId
            )
            : null;

        if (requestedCountryId && !selectedCountry) {
            return res.status(400).send(
                "Invalid country."
            );
        }

        const countryOptions = countries.map(
            country => ({
                countryId: country.country_id,

                countryName: country.country_name,

                selected:
                    country.country_id ===
                    selectedCountry?.country_id
            })
        );

        const allowedLimits = [10, 25, 50, 100];

        const requestedLimit =
            Number(req.query.limit || 25);

        if (!allowedLimits.includes(requestedLimit)) {
            return res.status(400).send(
                "Invalid page size."
            );
        }

        const limit = selectedCountry
            ? requestedLimit
            : 25;

        const limitOptions = allowedLimits.map(
            value => ({
                value,
                selected: value === limit
            })
        );

        res.vary("HX-Request");

        const isHtmx =
            req.get("HX-Request") === "true" &&
            req.get("HX-History-Restore-Request") !== "true";

        // Initial state without a selected country.
        if (!selectedCountry) {
            const viewData = {
                title: "Site Directory",
                activeSiteDirectory: true,
                hasCountry: false,
                countryOptions,
                limitOptions,
                search: ""
            };

            if (isHtmx) {
                return res.render(
                    "partials/site-directory-empty",
                    {
                        layout: false
                    }
                );
            }

            return res.render(
                "site-directory",
                viewData
            );
        }

        const countryId = selectedCountry.country_id;

        const search =
            (req.query.search || "").trim();

        if (search.length > 150) {
            return res.status(400).send(
                "Search text is too long."
            );
        }

        const requestedPage = Number(
            req.query.page || 1
        );

        if (
            !Number.isSafeInteger(requestedPage) ||
            requestedPage < 1
        ) {
            return res.status(400).send(
                "Invalid page number."
            );
        }

        // Retrieve data only after a country is selected.
        const [
            summary,
            allSites
        ] = await Promise.all([
            siteDirectoryModel.getCountrySummary(
                countryId
            ),

            siteDirectoryModel.getSitesByCountry(
                countryId
            )
        ]);

        const normalizedSearch =
            normalizeText(search);

        const filteredSites = search
            ? allSites.filter(site =>
                normalizeText(site.site_name)
                    .includes(normalizedSearch) ||

                String(site.site_id)
                    .includes(normalizedSearch)
            )
            : allSites;

        const totalResults = filteredSites.length;

        const totalPages = Math.max(
            1,
            Math.ceil(totalResults / limit)
        );

        const currentPage = Math.min(
            requestedPage,
            totalPages
        );

        const offset = (currentPage - 1) * limit;

        const displayedSites = filteredSites.slice(
            offset,
            offset + limit
        );

        const sites = displayedSites.map(
            (site, index) => ({
                number: offset + index + 1,

                siteId: site.site_id,

                siteName: site.site_name,

                segmentName: site.segment_name,

                segmentClass:
                    segmentClasses[site.segment_name] ||
                    "site-others",

                totalSystems:
                    formatNumber(site.total_systems),

                publicationCount:
                    formatNumber(site.publication_count),

                lastAppearance:
                    getPublicationLabel(site)
            })
        );

        const pages = createPagination(
            currentPage,
            totalPages,
            countryId,
            search,
            limit
        );

        const viewData = {
            title: "Site Directory",

            activeSiteDirectory: true,

            hasCountry: true,

            countryOptions,

            countryId,

            countryName:
                selectedCountry.country_name,

            search,

            hasSearch: Boolean(search),

            limitOptions,

            sites,

            hasResults: totalResults > 0,

            totalResults:
                formatNumber(totalResults),

            summary: {
                totalSites:
                    formatNumber(summary.total_sites),

                totalSystems:
                    formatNumber(summary.total_systems),

                totalRecords:
                    formatNumber(summary.total_records)
            },

            pagination: {
                currentPage,
                totalPages,

                showPagination: totalPages > 1,

                start: totalResults > 0
                    ? offset + 1
                    : 0,

                end: Math.min(
                    offset + limit,
                    totalResults
                ),

                pages,

                hasPrevious: currentPage > 1,

                hasNext: currentPage < totalPages,

                previousUrl: createPageUrl(
                    countryId,
                    search,
                    limit,
                    Math.max(1, currentPage - 1)
                ),

                nextUrl: createPageUrl(
                    countryId,
                    search,
                    limit,
                    Math.min(totalPages, currentPage + 1)
                )
            }
        };

        if (isHtmx) {
            return res.render(
                "partials/site-directory-results",
                {
                    ...viewData,
                    layout: false
                }
            );
        }

        return res.render(
            "site-directory",
            viewData
        );

    } catch (error) {
        console.error(
            "Site directory error:",
            error
        );

        return res.status(500).send(
            "Unable to retrieve the site directory."
        );
    }
}

module.exports = {
    getSiteDirectoryPage
};