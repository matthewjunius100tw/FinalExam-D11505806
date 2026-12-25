const pool = require("../config/database");

// Retrieve available ranking publications.
async function getRankingLists() {
    const sql = `
        SELECT
            list_id,
            publication_year,
            publication_month
        FROM ranking_lists
        ORDER BY
            publication_year DESC,
            publication_month DESC
    `;

    const [rows] = await pool.query(sql);

    return rows;
}

// Count ranked supercomputers in each segment
// for the selected ranking publication.
async function getSegmentDistribution(listId) {
    const sql = `
        SELECT
            sg.segment_id,
            sg.segment_name,

            COUNT(*) AS total_systems,

            ROUND(
                COUNT(*) * 100.0 /
                SUM(COUNT(*)) OVER (),
                2
            ) AS percentage

        FROM rankings AS r

        INNER JOIN site_listings AS sl
            ON sl.list_id = r.list_id
            AND sl.site_id = r.site_id

        INNER JOIN segments AS sg
            ON sg.segment_id = sl.segment_id

        WHERE r.list_id = ?

        GROUP BY
            sg.segment_id,
            sg.segment_name

        ORDER BY
            total_systems DESC,
            sg.segment_name ASC
    `;

    const [rows] = await pool.execute(
        sql,
        [listId]
    );

    return rows;
}

module.exports = {
    getRankingLists,
    getSegmentDistribution
};