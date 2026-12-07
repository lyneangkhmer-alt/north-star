"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const express = require("express");
const multer = require("multer");
const rateLimit = require("express-rate-limit");
const pool = require("../db");
const { asyncRoute } = require("../middleware");

const router = express.Router();
const uploadLimit = 2 * 1024 * 1024;
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: uploadLimit, files: 1 } });
const applicationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 8,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many applications from this connection. Please try again later." }
});
const contactLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 10, standardHeaders: "draft-8", legacyHeaders: false });
const privateUploadPath = path.resolve(__dirname, "..", "..", "uploads", "private");

function cleanText(value, maxLength) {
  return String(value || "").trim().slice(0, maxLength);
}

function validImage(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "jpg";
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "png";
  if (buffer.length >= 12 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value &&
    date <= new Date() && date >= new Date("1900-01-01T00:00:00.000Z");
}

router.get("/site", asyncRoute(async function (req, res) {
  const [[students], [teachers], [applications], [courses], [teacherList]] = await Promise.all([
    pool.query("SELECT COUNT(*) AS count FROM students WHERE status = 'active'"),
    pool.query("SELECT COUNT(*) AS count FROM teachers WHERE is_active = 1"),
    pool.query("SELECT COUNT(*) AS count FROM applications WHERE status = 'approved'"),
    pool.query("SELECT id, name, description, grade_level, tuition_fee FROM courses WHERE is_active = 1 ORDER BY grade_level, name"),
    pool.query("SELECT full_name, subject_specialization, email FROM teachers WHERE is_active = 1 ORDER BY full_name LIMIT 12")
  ]);
  res.set("Cache-Control", "no-store").json({
    school: process.env.SCHOOL_NAME || "Northstar Academy",
    currency: process.env.SCHOOL_CURRENCY || "USD",
    stats: { students: students[0].count, teachers: teachers[0].count, graduates: applications[0].count },
    courses: courses,
    teachers: teacherList
  });
}));

router.post("/applications", applicationLimiter, upload.single("photo"), asyncRoute(async function (req, res) {
  const fullName = cleanText(req.body.fullName, 120);
  const gender = cleanText(req.body.gender, 30);
  const dateOfBirth = cleanText(req.body.dateOfBirth, 10);
  const phone = cleanText(req.body.phone, 40);
  const email = cleanText(req.body.email, 190).toLowerCase();
  const address = cleanText(req.body.address, 500);
  const guardianName = cleanText(req.body.guardianName, 120);
  const guardianPhone = cleanText(req.body.guardianPhone, 40);
  const previousEducation = cleanText(req.body.previousEducation, 200);
  const courseId = Number(req.body.courseId);
  if (!fullName || !["female", "male", "other", "prefer_not_to_say"].includes(gender) || !validDate(dateOfBirth) ||
      !phone || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !address || !guardianName || !guardianPhone ||
      !Number.isSafeInteger(courseId) || courseId < 1) {
    return res.status(400).json({ error: "Complete all required fields with valid information." });
  }
  let photoKey = null;
  if (req.file) {
    const extension = validImage(req.file.buffer);
    if (!extension) return res.status(400).json({ error: "Upload a valid JPEG, PNG, or WebP photo." });
    photoKey = crypto.randomUUID() + "." + extension;
  }
  const registrationNo = "APP-" + new Date().getFullYear() + "-" + crypto.randomBytes(5).toString("hex").toUpperCase();
  const connection = await pool.getConnection();
  let photoWritten = false;
  try {
    await connection.beginTransaction();
    const [existing] = await connection.execute(
      "SELECT id FROM applications WHERE email = ? AND status IN ('pending','approved') LIMIT 1 FOR UPDATE",
      [email]
    );
    const [registered] = await connection.execute("SELECT id FROM students WHERE email = ? LIMIT 1", [email]);
    if (existing.length || registered.length) {
      await connection.rollback();
      return res.status(409).json({ error: "An active application or student account already uses this email." });
    }
    const [course] = await connection.execute("SELECT id FROM courses WHERE id = ? AND is_active = 1", [courseId]);
    if (!course.length) {
      await connection.rollback();
      return res.status(400).json({ error: "Select an available course." });
    }
    if (req.file && photoKey) {
      await fs.mkdir(privateUploadPath, { recursive: true });
      await fs.writeFile(path.join(privateUploadPath, photoKey), req.file.buffer, { flag: "wx" });
      photoWritten = true;
    }
    const [result] = await connection.execute(
      "INSERT INTO applications (registration_no, full_name, gender, date_of_birth, phone, email, address, guardian_name, guardian_phone, previous_education, course_id, photo_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [registrationNo, fullName, gender, dateOfBirth, phone, email, address, guardianName, guardianPhone, previousEducation || null, courseId, photoKey]
    );
    await connection.execute(
      "INSERT INTO registration_history (application_id, actor_user_id, previous_status, new_status, note) VALUES (?, NULL, NULL, 'pending', 'Submitted online')",
      [result.insertId]
    );
    await connection.commit();
    res.status(201).json({ registrationNo, status: "pending", message: "Application received. Keep your registration number to check its status." });
  } catch (error) {
    await connection.rollback();
    if (photoWritten && photoKey) {
      try {
        await fs.unlink(path.join(privateUploadPath, photoKey));
      } catch (cleanupError) {
        if (cleanupError.code !== "ENOENT") console.error("Could not remove an abandoned application photo.", cleanupError);
      }
    }
    throw error;
  } finally {
    connection.release();
  }
}));

router.get("/applications/status", asyncRoute(async function (req, res) {
  const registrationNo = cleanText(req.query.registrationNo, 40).toUpperCase();
  const email = cleanText(req.query.email, 190).toLowerCase();
  if (!/^APP-\d{4}-[A-F0-9]{10}$/.test(registrationNo) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "Enter your registration number and application email." });
  }
  const [rows] = await pool.execute(
    "SELECT a.registration_no, a.full_name, a.status, a.submitted_at, a.reviewed_at, c.name AS course_name, c.grade_level FROM applications a JOIN courses c ON c.id = a.course_id WHERE a.registration_no = ? AND a.email = ? LIMIT 1",
    [registrationNo, email]
  );
  if (!rows.length) return res.status(404).json({ error: "No application matched those details." });
  res.set("Cache-Control", "no-store").json({ application: rows[0] });
}));

router.post("/contact", contactLimiter, asyncRoute(async function (req, res) {
  const name = cleanText(req.body.name, 120);
  const email = cleanText(req.body.email, 190).toLowerCase();
  const message = cleanText(req.body.message, 3000);
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 5) {
    return res.status(400).json({ error: "Enter your name, a valid email, and a message." });
  }
  await pool.execute("INSERT INTO contact_messages (full_name, email, message) VALUES (?, ?, ?)", [name, email, message]);
  res.status(201).json({ message: "Thanks for contacting the school. We will be in touch." });
}));

module.exports = router;
