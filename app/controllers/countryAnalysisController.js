const model = require(
    "../models/countryAnalysisModel"
);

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

// Display the Country Analysis page.
async function showCountryAnalysis(req, res) {
    const {
        country_id = "",
        list_id = ""
    } = req.query;

    // Validate query parameter types.
    if (
        typeof country_id !== "string" ||
        typeof list_id !== "string"
    ) {
        return res.status(400).send(
            "Select one country and one publication."
        );
    }

    // Retrieve available filter options.
    const [
        countries,
        lists
    ] = await Promise.all([
        model.getCountries(),
        model.getRankingLists()
    ]);

    // Handle unavailable reference data.
    if (
        !countries.length ||
        !lists.length
    ) {
        return res.status(503).send(
            "Countries or publications unavailable."
        );
    }

    // Identify the selected country.
    const country = countries.find(
        item =>
            String(item.country_id) ===
            country_id
    );

    // Identify the selected publication.
    const list = lists.find(
        item =>
            String(item.list_id) ===
            list_id
    );

    // Reject invalid filter values.
    if (
        (country_id && !country) ||
        (list_id && !list)
    ) {
        return res.status(400).send(
            "Invalid country or publication."
        );
    }

    // Analysis requires both filters.
    const ready = Boolean(
        country && list
    );

    // Retrieve country-specific segment data.
    const data = ready
        ? await model.getCountrySegments(
            country.country_id,
            list.list_id
        )
        : [];

    // Calculate the total number of systems.
    const total = data.reduce(
        (sum, row) =>
            sum + Number(row.systems),
        0
    );

    // Prepare the result table.
    const rows = data.map(
        (row, index) => ({
            number: index + 1,

            segment: row.segment,

            systems: Number(
                row.systems
            ),

            share: total
                ? (
                    100 *
                    Number(row.systems) /
                    total
                ).toFixed(1)
                : "0.0"
        })
    );

    // Prepare country dropdown options.
    const countryOptions = countries.map(
        item => ({
            id: item.country_id,

            name: item.country_name,

            selected:
                item === country
        })
    );

    // Prepare publication dropdown options.
    const publicationOptions = lists.map(
        item => ({
            id: item.list_id,

            name: getPublicationLabel(
                item
            ),

            selected:
                item === list
        })
    );

    // Render the Country Analysis page.
    res.render(
        "country-analysis",
        {
            title: "Country Analysis",

            activeCountryAnalysis: true,

            countries: countryOptions,

            lists: publicationOptions,

            ready,

            rows,

            total,

            country:
                country?.country_name,

            publication:
                list &&
                getPublicationLabel(list)
        }
    );
}

module.exports = {
    showCountryAnalysis
};