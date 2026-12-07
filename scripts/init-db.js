"use strict";

require("dotenv").config();
const fs = require("node:fs/promises");
const path = require("node:path");
const mysql = require("mysql2/promise");

async function main() {
  const database = process.env.DB_NAME || "northstar_school";
  if (!/^[a-zA-Z0-9_]+$/.test(database)) throw new Error("DB_NAME may contain only letters, numbers, and underscores.");
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_SETUP_USER || process.env.DB_USER || "root",
    password: process.env.DB_SETUP_PASSWORD == null ? (process.env.DB_PASSWORD || "") : process.env.DB_SETUP_PASSWORD,
    multipleStatements: false
  });
  try {
    await connection.query("CREATE DATABASE IF NOT EXISTS `" + database + "` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci");
    await connection.changeUser({ database: database });
    const schema = await fs.readFile(path.join(__dirname, "..", "database", "schema.sql"), "utf8");
    const statements = schema.split(";").map(function (statement) { return statement.trim(); }).filter(Boolean);
    for (const statement of statements) await connection.query(statement);

    const [existingCourses] = await connection.query("SELECT COUNT(*) AS count FROM courses");
    if (Number(existingCourses[0].count) === 0) {
      await connection.beginTransaction();
      try {
        const subjects = ["Mathematics", "English", "Science", "Social Studies"];
        for (let grade = 1; grade <= 8; grade++) {
          const gradeName = "Grade " + grade;
          const [courseResult] = await connection.execute(
            "INSERT INTO courses (name, description, grade_level, tuition_fee) VALUES (?, ?, ?, ?)",
            [gradeName + " General Studies", "Core learning programme for " + gradeName + ".", gradeName, 50]
          );
          const [classResult] = await connection.execute(
            "INSERT INTO classes (course_id, name, academic_year, room, capacity) VALUES (?, ?, ?, ?, ?)",
            [courseResult.insertId, gradeName + " A", String(new Date().getFullYear()) + "-" + String(new Date().getFullYear() + 1), "Room " + grade, 40]
          );
          for (let index = 0; index < subjects.length; index++) {
            await connection.execute(
              "INSERT INTO subjects (course_id, code, name) VALUES (?, ?, ?)",
              [courseResult.insertId, "G" + grade + "-S" + (index + 1), subjects[index]]
            );
          }
          if (!classResult.insertId) throw new Error("Could not create sample class.");
        }
        await connection.commit();
      } catch (error) {
        await connection.rollback();
        throw error;
      }
    }
    console.log("MySQL schema is ready. Seeded eight courses and sample classes if the catalogue was empty.");
  } finally {
    await connection.end();
  }
}

main().catch(function (error) {
  console.error("Database setup failed:", error.message);
  process.exitCode = 1;
});
