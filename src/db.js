"use strict";

const fs = require("node:fs");
const mysql = require("mysql2/promise");

const config = {
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "northstar_app",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "northstar_school",
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
  queueLimit: 0,
  decimalNumbers: true,
  dateStrings: true,
  timezone: "Z",
  ssl: process.env.DB_SSL_CA_FILE ? { ca: fs.readFileSync(process.env.DB_SSL_CA_FILE) } : undefined
};

if (!Number.isInteger(config.port) || !Number.isInteger(config.connectionLimit) ||
    !/^[a-zA-Z0-9_]+$/.test(config.database)) {
  throw new Error("Invalid MySQL connection configuration.");
}

const pool = mysql.createPool(config);

module.exports = pool;
