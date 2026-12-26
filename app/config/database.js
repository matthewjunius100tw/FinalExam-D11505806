const mysql = require("mysql2/promise");
const fs = require("fs");

// Determine the location of the MySQL public key.
const publicKeyPath =
    process.env.DB_PUBLIC_KEY_PATH ||
    "/tmp/mysql-public.pem";

// Create a reusable MySQL connection pool.
const pool = mysql.createPool({

    // Database connection configuration
    host: process.env.DB_HOST,

    port: Number(
        process.env.DB_PORT || 3306
    ),

    user: process.env.DB_USER,

    password: process.env.DB_PASSWORD,

    database: process.env.DB_NAME,

    // MySQL public key authentication
    serverPublicKey: fs.readFileSync(
        publicKeyPath,
        "utf8"
    ),

    // Connection pool configuration
    waitForConnections: true,

    connectionLimit: 10,

    queueLimit: 0,

    // Character encoding and connection timeout
    charset: "utf8mb4",

    connectTimeout: 10000
});

module.exports = pool;