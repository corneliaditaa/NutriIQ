const { Pool } = require("pg");

const pool = new Pool({
    host: "localhost",
    user: "postgres",
    password: "softeng",
    database: "nutrition_app",
    port: 4000
});

module.exports = pool;