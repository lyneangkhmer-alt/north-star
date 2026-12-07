"use strict";

require("dotenv").config();
const bcrypt = require("bcryptjs");
const pool = require("../src/db");
const { email } = require("../src/validation");

async function main() {
  const adminEmail = email(process.env.ADMIN_EMAIL);
  const password = process.env.ADMIN_PASSWORD || "";
  if (!adminEmail || password.length < 12 || password.length > 128 ||
      !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    throw new Error("Set ADMIN_EMAIL and an ADMIN_PASSWORD of 12+ characters containing upper/lowercase letters and a number.");
  }
  const passwordHash = await bcrypt.hash(password, 12);
  try {
    await pool.execute("INSERT INTO users (email, password_hash, role) VALUES (?, ?, 'admin')", [adminEmail, passwordHash]);
    console.log("Administrator account created for " + adminEmail + ".");
  } finally {
    await pool.end();
  }
}

main().catch(function (error) {
  console.error("Could not create administrator:", error.code === "ER_DUP_ENTRY" ? "that email already has an account." : error.message);
  process.exitCode = 1;
});
