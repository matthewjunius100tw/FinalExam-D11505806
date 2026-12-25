const pool = require("../config/database");

// Retrieve available countries in alphabetical order.
async function getCountries() {
    const sql = `
        SELECT
            country_id,
            country_name
        FROM countries
        ORDER BY country_name ASC
    `;

    const [rows] = await pool.query(sql);

    return rows;
}

// Retrieve historical statistics for the selected country.
async function getCountrySummary(countryId) {
    const sql = `
        SELECT
            COUNT(DISTINCT s.site_id) AS total_sites,

            COUNT(DISTINCT r.system_id) AS total_systems,

            COUNT(r.system_id) AS total_records

        FROM sites AS s

        LEFT JOIN rankings AS r
            ON r.site_id = s.site_id

        WHERE s.country_id = ?
    `;

    const [rows] = await pool.execute(
        sql,
        [countryId]
    );

    return rows[0];
}

// Retrieve the latest recorded name and segment
// for each distinct hosting site.
async function getSitesByCountry(countryId) {
    const sql = `
        WITH site_history AS (
            SELECT
                s.site_id,
                sl.site_name,
                sg.segment_name,
                rl.publication_year,
                rl.publication_month,

                COUNT(*) OVER (
                    PARTITION BY s.site_id
                ) AS publication_count,

                ROW_NUMBER() OVER (
                    PARTITION BY s.site_id
                    ORDER BY
                        rl.publication_year DESC,
                        rl.publication_month DESC
                ) AS latest_row

            FROM sites AS s

            INNER JOIN site_listings AS sl
                ON sl.site_id = s.site_id

            INNER JOIN ranking_lists AS rl
                ON rl.list_id = sl.list_id

            INNER JOIN segments AS sg
                ON sg.segment_id = sl.segment_id

            WHERE s.country_id = ?
        ),

        site_systems AS (
            SELECT
                r.site_id,

                COUNT(
                    DISTINCT r.system_id
                ) AS total_systems

            FROM rankings AS r

            INNER JOIN sites AS s
                ON s.site_id = r.site_id

            WHERE s.country_id = ?

            GROUP BY r.site_id
        )

        SELECT
            h.site_id,
            h.site_name,
            h.segment_name,
            h.publication_year,
            h.publication_month,
            h.publication_count,

            COALESCE(
                ss.total_systems,
                0
            ) AS total_systems

        FROM site_history AS h

        LEFT JOIN site_systems AS ss
            ON ss.site_id = h.site_id

        WHERE h.latest_row = 1

        ORDER BY
            h.site_name ASC,
            h.site_id ASC
    `;

    const [rows] = await pool.execute(
        sql,
        [countryId, countryId]
    );

    return rows;
}

module.exports = {
    getCountries,
    getCountrySummary,
    getSitesByCountry
};