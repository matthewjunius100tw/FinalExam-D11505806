const pool = require("../config/database");

const {
    getRankingLists
} = require("./homeModel");


// Retrieve all systems belonging to the
// selected ranking publications.
async function getSystems(ids) {

    if (!ids.length) {
        return [];
    }

    const placeholders = ids
        .map(() => "?")
        .join(",");

    const sql = `
        SELECT
            r.list_id,
            r.system_id,
            r.rank_position,
            r.computer_description,
            r.total_cores,
            r.rmax,
            r.rpeak,

            m.manufacturer_name,

            l.site_name,

            g.segment_name,

            c.country_name

        FROM rankings AS r

        INNER JOIN manufacturers AS m
            ON m.manufacturer_id =
                r.manufacturer_id

        INNER JOIN sites AS s
            ON s.site_id = r.site_id

        INNER JOIN countries AS c
            ON c.country_id = s.country_id

        INNER JOIN site_listings AS l
            ON l.site_id = r.site_id
            AND l.list_id = r.list_id

        INNER JOIN segments AS g
            ON g.segment_id = l.segment_id

        WHERE r.list_id IN (${placeholders})

        ORDER BY
            r.rank_position ASC
    `;

    const [rows] = await pool.execute(
        sql,
        ids
    );

    return rows;
}


module.exports = {
    getRankingLists,
    getSystems
};