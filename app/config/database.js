const mysql = require("mysql2/promise");
const fs = require("fs");

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,

    serverPublicKey: fs.readFileSync(
        "/tmp/mysql-public.pem",
        "utf8"
    ),

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,

    charset: "utf8mb4",
    connectTimeout: 10000
});

module.exports = pool;