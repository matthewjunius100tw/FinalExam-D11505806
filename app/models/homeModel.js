const pool = require("../config/database");

// Retrieve all ranking publications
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

// Retrieve dashboard summary statistics
async function getDashboardSummary(listId) {
    const sql = `
        SELECT
            COUNT(*) AS total_systems,
            COUNT(DISTINCT s.country_id) AS total_countries,
            COUNT(DISTINCT r.site_id) AS total_sites,
            SUM(r.rmax) AS total_rmax,
            SUM(r.rpeak) AS total_rpeak,
            SUM(r.total_cores) AS total_cores
        FROM rankings AS r
        INNER JOIN sites AS s
            ON s.site_id = r.site_id
        WHERE r.list_id = ?
    `;

    const [rows] = await pool.execute(sql, [listId]);

    return rows[0];
}

// Retrieve historical global performance
async function getPerformanceTrend(year, month) {
    const sql = `
        SELECT
            rl.list_id,
            rl.publication_year,
            rl.publication_month,
            SUM(r.rmax) AS total_rmax,
            SUM(r.rpeak) AS total_rpeak
        FROM ranking_lists AS rl
        INNER JOIN rankings AS r
            ON r.list_id = rl.list_id
        WHERE
            (rl.publication_year, rl.publication_month)
            <= (?, ?)
        GROUP BY
            rl.list_id,
            rl.publication_year,
            rl.publication_month
        ORDER BY
            rl.publication_year,
            rl.publication_month
    `;

    const [rows] = await pool.execute(sql, [year, month]);

    return rows;
}

// Retrieve segment distribution
async function getSegmentDistribution(listId) {
    const sql = `
        SELECT
            sg.segment_id,
            sg.segment_name,
            COUNT(*) AS total_systems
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
            sg.segment_name
    `;

    const [rows] = await pool.execute(sql, [listId]);

    return rows;
}

// Retrieve the ten leading countries
async function getLeadingCountries(listId) {
    const sql = `
        SELECT
            c.country_id,
            c.country_name,
            COUNT(*) AS total_systems
        FROM rankings AS r
        INNER JOIN sites AS s
            ON s.site_id = r.site_id
        INNER JOIN countries AS c
            ON c.country_id = s.country_id
        WHERE r.list_id = ?
        GROUP BY
            c.country_id,
            c.country_name
        ORDER BY
            total_systems DESC,
            c.country_name
        LIMIT 10
    `;

    const [rows] = await pool.execute(sql, [listId]);

    return rows;
}

// Retrieve the ten highest-ranked supercomputers
async function getTopSystems(listId) {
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
            c.country_name
        FROM rankings AS r
        INNER JOIN manufacturers AS m
            ON m.manufacturer_id = r.manufacturer_id
        INNER JOIN site_listings AS sl
            ON sl.list_id = r.list_id
            AND sl.site_id = r.site_id
        INNER JOIN sites AS s
            ON s.site_id = sl.site_id
        INNER JOIN countries AS c
            ON c.country_id = s.country_id
        WHERE r.list_id = ?
        ORDER BY r.rank_position ASC
        LIMIT 10
    `;

    const [rows] = await pool.execute(sql, [listId]);

    return rows;
}

module.exports = {
    getRankingLists,
    getDashboardSummary,
    getPerformanceTrend,
    getSegmentDistribution,
    getLeadingCountries,
    getTopSystems
};