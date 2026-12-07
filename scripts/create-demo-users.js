"use strict";

require("dotenv").config();
const crypto = require("node:crypto");
const bcrypt = require("bcryptjs");
const pool = require("../src/db");

function temporaryPassword() {
  return "Aa1!" + crypto.randomBytes(24).toString("base64url");
}

async function main() {
  const accounts = [
    { email: "admin.demo@northstar.example.edu", role: "admin", name: "Demo Administrator" },
    { email: "student1@northstar.example.edu", role: "student", name: "Alex Morgan" },
    { email: "student2@northstar.example.edu", role: "student", name: "Jordan Lee" }
  ];
  const passwords = accounts.map(temporaryPassword);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existing] = await connection.execute(
      "SELECT email FROM users WHERE email IN (?, ?, ?) FOR UPDATE",
      accounts.map(function (account) { return account.email; })
    );
    if (existing.length) {
      throw new Error("Demo accounts already exist. No records were changed; use the existing logins or remove them deliberately before recreating.");
    }

    const [classes] = await connection.query(
      "SELECT c.id, c.course_id, c.academic_year FROM classes c WHERE c.is_active = 1 AND c.capacity >= 2 AND (SELECT COUNT(*) FROM enrollments e WHERE e.class_id = c.id AND e.status = 'active') <= c.capacity - 2 ORDER BY c.id LIMIT 1 FOR UPDATE"
    );
    if (!classes.length) throw new Error("No active class has space for both demo students. Add a class or free two seats first.");

    const userIds = [];
    for (let index = 0; index < accounts.length; index++) {
      const passwordHash = await bcrypt.hash(passwords[index], 12);
      const [user] = await connection.execute(
        "INSERT INTO users (email, password_hash, role, must_change_password) VALUES (?, ?, ?, 1)",
        [accounts[index].email, passwordHash, accounts[index].role]
      );
      userIds.push(user.insertId);
    }

    for (let index = 1; index < accounts.length; index++) {
      const student = accounts[index];
      const [result] = await connection.execute(
        "INSERT INTO students (user_id, student_code, full_name, gender, date_of_birth, phone, email, address, course_id, enrolled_on) VALUES (?, ?, ?, 'prefer_not_to_say', ?, ?, ?, ?, ?, CURRENT_DATE)",
        [
          userIds[index],
          "DEMO-" + String(index).padStart(3, "0"),
          student.name,
          index === 1 ? "2012-04-12" : "2013-09-23",
          "+1-555-010" + index,
          student.email,
          "Demo address",
          classes[0].course_id
        ]
      );
      await connection.execute(
        "INSERT INTO parents (student_id, full_name, phone) VALUES (?, ?, ?)",
        [result.insertId, "Demo Guardian " + index, "+1-555-020" + index]
      );
      await connection.execute(
        "INSERT INTO enrollments (student_id, class_id, academic_year, starts_on) VALUES (?, ?, ?, CURRENT_DATE)",
        [result.insertId, classes[0].id, classes[0].academic_year]
      );
    }

    await connection.commit();
    console.log("Created demo accounts. Save these temporary passwords; they are shown only once:");
    accounts.forEach(function (account, index) {
      console.log(account.role + " | " + account.email + " | " + passwords[index]);
    });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
    await pool.end();
  }
}

main().catch(function (error) {
  console.error("Could not create demo accounts:", error.message);
  process.exitCode = 1;
});
