const pool = require("../config/database");

const {
    getRankingLists
} = require("./homeModel");

// Retrieve ranked supercomputers within
// the selected publication and rank range.
async function getRankings(
    listId,
    min,
    max
) {
    const sql = `
        SELECT
            r.rank_position,
            r.system_id,
            r.computer_description,
            r.rmax,
            r.rpeak,
            r.total_cores,

            m.manufacturer_name,

            sl.site_name,

            c.country_name,

            sg.segment_name

        FROM rankings AS r

        LEFT JOIN manufacturers AS m
            ON m.manufacturer_id =
                r.manufacturer_id

        LEFT JOIN sites AS s
            ON s.site_id = r.site_id

        LEFT JOIN countries AS c
            ON c.country_id = s.country_id

        LEFT JOIN site_listings AS sl
            ON sl.site_id = r.site_id
            AND sl.list_id = r.list_id

        LEFT JOIN segments AS sg
            ON sg.segment_id = sl.segment_id

        WHERE
            r.list_id = ?
            AND r.rank_position BETWEEN ? AND ?

        ORDER BY
            r.rank_position ASC,
            r.system_id ASC
    `;

    const [rows] = await pool.execute(
        sql,
        [
            listId,
            min,
            max
        ]
    );

    return rows;
}

module.exports = {
    getRankingLists,
    getRankings
};