const pool = require("../config/database");

// Retrieve available System IDs.
async function getSystems() {
    const sql = `
        SELECT DISTINCT
            system_id
        FROM rankings
        ORDER BY system_id ASC
    `;

    const [rows] = await pool.query(sql);

    return rows;
}

// Retrieve historical ranking and performance records.
async function getHistory(systemId) {
    const sql = `
        SELECT
            l.publication_year,
            l.publication_month,

            r.rank_position,
            r.computer_description,
            r.total_cores,
            r.rmax,
            r.rpeak,

            m.manufacturer_name,

            sl.site_name,

            sg.segment_name,

            c.country_name

        FROM ranking_lists AS l

        LEFT JOIN rankings AS r
            ON r.list_id = l.list_id
            AND r.system_id = ?

        LEFT JOIN manufacturers AS m
            ON m.manufacturer_id =
                r.manufacturer_id

        LEFT JOIN site_listings AS sl
            ON sl.site_id = r.site_id
            AND sl.list_id = l.list_id

        LEFT JOIN segments AS sg
            ON sg.segment_id = sl.segment_id

        LEFT JOIN sites AS s
            ON s.site_id = r.site_id

        LEFT JOIN countries AS c
            ON c.country_id = s.country_id

        ORDER BY
            l.publication_year ASC,
            l.publication_month ASC
    `;

    const [rows] = await pool.execute(
        sql,
        [systemId]
    );

    return rows;
}

module.exports = {
    getSystems,
    getHistory
};