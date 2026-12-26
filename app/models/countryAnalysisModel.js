const pool = require("../config/database");

const {
    getCountries
} = require("./siteDirectoryModel");

const {
    getRankingLists
} = require("./segmentDistributionModel");

// Retrieve supercomputer counts by segment
// for a selected country and ranking publication.
async function getCountrySegments(
    countryId,
    listId
) {
    const sql = `
        SELECT
            COALESCE(
                sg.segment_name,
                'Unclassified'
            ) AS segment,

            COUNT(
                DISTINCT r.system_id
            ) AS systems

        FROM rankings AS r

        INNER JOIN sites AS s
            ON s.site_id = r.site_id

        LEFT JOIN site_listings AS sl
            ON sl.site_id = r.site_id
            AND sl.list_id = r.list_id

        LEFT JOIN segments AS sg
            ON sg.segment_id = sl.segment_id

        WHERE
            s.country_id = ?
            AND r.list_id = ?

        GROUP BY
            COALESCE(
                sg.segment_name,
                'Unclassified'
            )

        ORDER BY
            systems DESC,
            segment ASC
    `;

    const [rows] = await pool.execute(
        sql,
        [
            countryId,
            listId
        ]
    );

    return rows;
}

module.exports = {
    getCountries,
    getRankingLists,
    getCountrySegments
};