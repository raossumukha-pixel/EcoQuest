
require("dotenv").config();

const mysql = require("mysql2/promise");

const db = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,

    ssl: {
        minVersion: "TLSv1.2"
    },

    waitForConnections: true,
    connectionLimit: 10
});

async function checkDatabase() {
    try {
        const connection = await db.getConnection();

        console.log("✅ EcoQuest TiDB database connected!");

        connection.release();
    } catch (error) {
        console.log("❌ Database connection error:");
        console.log(error.message);
    }
}

checkDatabase();

module.exports = db;
