const pool = require("../config/database");

// Retrieve all available ranking publications.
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

// Retrieve all standardized geographical regions.
async function getRegions() {
    const sql = `
        SELECT
            region_id,
            region_name
        FROM regions
        ORDER BY region_name ASC
    `;

    const [rows] = await pool.query(sql);

    return rows;
}

// Calculate regional performance for each ranking publication.
async function getRegionalPerformance(filters = {}) {
    const {
        listId = null,
        regionId = null,
        sort = "desc"
    } = filters;

    const conditions = [];
    const parameters = [];

    if (listId !== null) {
        conditions.push("r.list_id = ?");
        parameters.push(listId);
    }

    if (regionId !== null) {
        conditions.push("rg.region_id = ?");
        parameters.push(regionId);
    }

    const whereClause = conditions.length > 0
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

    const sortDirection = sort === "asc"
        ? "ASC"
        : "DESC";

    const sql = `
        SELECT
            rl.list_id,
            rl.publication_year,
            rl.publication_month,
            rg.region_id,
            rg.region_name,

            COUNT(*) AS total_systems,

            AVG(r.rmax) AS average_rmax,

            MIN(r.rmax) AS minimum_rmax,

            MAX(r.rmax) AS maximum_rmax

        FROM rankings AS r

        INNER JOIN ranking_lists AS rl
            ON rl.list_id = r.list_id

        INNER JOIN sites AS s
            ON s.site_id = r.site_id

        INNER JOIN countries AS c
            ON c.country_id = s.country_id

        INNER JOIN regions AS rg
            ON rg.region_id = c.region_id

        ${whereClause}

        GROUP BY
            rl.list_id,
            rl.publication_year,
            rl.publication_month,
            rg.region_id,
            rg.region_name

        ORDER BY
            rl.publication_year DESC,
            rl.publication_month DESC,
            AVG(r.rmax) ${sortDirection},
            rg.region_name ASC
    `;

    const [rows] = await pool.execute(
        sql,
        parameters
    );

    return rows;
}

module.exports = {
    getRankingLists,
    getRegions,
    getRegionalPerformance
};