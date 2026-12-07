"use strict";

const express = require("express");
const pool = require("../db");
const { asyncRoute, requireRole } = require("../middleware");

const router = express.Router();
router.use(requireRole("student"));

async function ownStudent(userId) {
  const [rows] = await pool.execute("SELECT id FROM students WHERE user_id = ? AND status = 'active'", [userId]);
  return rows.length ? Number(rows[0].id) : 0;
}

router.get("/overview", asyncRoute(async function (req, res) {
  const studentId = await ownStudent(req.session.user.id);
  if (!studentId) return res.status(403).json({ error: "No active student profile is linked to this account." });
  const [[student], [attendance], [grades], [payments], [announcements]] = await Promise.all([
    pool.execute(
      "SELECT s.id, s.student_code, s.full_name, s.email, s.phone, s.address, c.name AS course_name, c.grade_level, cl.name AS class_name, e.academic_year, c.tuition_fee FROM students s JOIN courses c ON c.id = s.course_id LEFT JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' LEFT JOIN classes cl ON cl.id = e.class_id WHERE s.id = ?",
      [studentId]
    ),
    pool.execute("SELECT COUNT(*) AS total, SUM(status = 'present') AS present FROM attendance WHERE student_id = ?", [studentId]),
    pool.execute("SELECT COUNT(*) AS total, COALESCE(AVG(score / max_score * 100),0) AS average FROM grades WHERE student_id = ?", [studentId]),
    pool.execute("SELECT COALESCE(SUM(amount),0) AS paid FROM payments WHERE student_id = ? AND tuition_month = DATE_FORMAT(CURRENT_DATE, '%Y-%m-01') AND status = 'completed'", [studentId]),
    pool.execute("SELECT id, title, body, audience, published_at FROM announcements WHERE audience IN ('all','students') ORDER BY published_at DESC LIMIT 10")
  ]);
  if (!student.length) return res.status(404).json({ error: "Student profile not found." });
  const profile = student[0];
  res.json({
    student: profile,
    attendance: { total: Number(attendance[0].total), present: Number(attendance[0].present || 0) },
    gradeAverage: Number(Number(grades[0].average).toFixed(1)),
    tuition: { fee: Number(profile.tuition_fee), paid: Number(payments[0].paid), outstanding: Math.max(0, Number(profile.tuition_fee) - Number(payments[0].paid)) },
    announcements: announcements
  });
}));

router.get("/academics", asyncRoute(async function (req, res) {
  const studentId = await ownStudent(req.session.user.id);
  if (!studentId) return res.status(403).json({ error: "No active student profile is linked to this account." });
  const [[grades], [attendance], [homework], [subjects], [payments]] = await Promise.all([
    pool.execute(
      "SELECT g.id, g.grade_type, g.title, g.score, g.max_score, g.feedback, g.recorded_at, s.name AS subject_name FROM grades g JOIN subjects s ON s.id = g.subject_id WHERE g.student_id = ? ORDER BY g.recorded_at DESC",
      [studentId]
    ),
    pool.execute(
      "SELECT a.attendance_date, a.status, a.notes, s.name AS subject_name FROM attendance a JOIN subjects s ON s.id = a.subject_id WHERE a.student_id = ? ORDER BY a.attendance_date DESC LIMIT 120",
      [studentId]
    ),
    pool.execute(
      "SELECT h.title, h.description, h.due_date, h.max_score, hr.score, hr.feedback, hr.status, s.name AS subject_name FROM homework_results hr JOIN homework h ON h.id = hr.homework_id JOIN subjects s ON s.id = h.subject_id WHERE hr.student_id = ? ORDER BY h.due_date DESC LIMIT 100",
      [studentId]
    ),
    pool.execute(
      "SELECT DISTINCT s.id, s.code, s.name, ct.day_of_week, ct.starts_at, ct.ends_at, ct.room, t.full_name AS teacher_name FROM enrollments e JOIN classes c ON c.id = e.class_id JOIN class_teachers ct ON ct.class_id = c.id JOIN subjects s ON s.id = ct.subject_id LEFT JOIN teachers t ON t.id = ct.teacher_id WHERE e.student_id = ? AND e.status = 'active' ORDER BY s.name",
      [studentId]
    ),
    pool.execute("SELECT id, amount, payment_date, tuition_month, method, reference, status FROM payments WHERE student_id = ? ORDER BY payment_date DESC LIMIT 100", [studentId])
  ]);
  res.json({ grades, attendance, homework, subjects, payments });
}));

router.get("/announcements", asyncRoute(async function (req, res) {
  const [rows] = await pool.query("SELECT id, title, body, audience, published_at FROM announcements WHERE audience IN ('all','students') ORDER BY published_at DESC LIMIT 100");
  res.json({ announcements: rows });
}));

module.exports = router;
