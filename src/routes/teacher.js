"use strict";

const express = require("express");
const pool = require("../db");
const { asyncRoute, requireRole } = require("../middleware");
const { amount, date, id, text } = require("../validation");

const router = express.Router();
router.use(requireRole("teacher"));

async function teacherIdForUser(userId) {
  const [rows] = await pool.execute("SELECT id FROM teachers WHERE user_id = ? AND is_active = 1", [userId]);
  return rows.length ? Number(rows[0].id) : 0;
}

async function assignedClass(teacherId, classId, subjectId) {
  const values = subjectId ? [teacherId, classId, subjectId] : [teacherId, classId];
  const sql = subjectId
    ? "SELECT ct.class_id, ct.subject_id FROM class_teachers ct WHERE ct.teacher_id = ? AND ct.class_id = ? AND ct.subject_id = ?"
    : "SELECT ct.class_id, ct.subject_id FROM class_teachers ct WHERE ct.teacher_id = ? AND ct.class_id = ?";
  const [rows] = await pool.execute(sql, values);
  return rows;
}

router.get("/dashboard", asyncRoute(async function (req, res) {
  const teacherId = await teacherIdForUser(req.session.user.id);
  if (!teacherId) return res.status(403).json({ error: "No active teacher profile is linked to this account." });
  const [[classes], [students], [homework]] = await Promise.all([
    pool.execute("SELECT COUNT(DISTINCT class_id) AS total FROM class_teachers WHERE teacher_id = ?", [teacherId]),
    pool.execute("SELECT COUNT(DISTINCT e.student_id) AS total FROM class_teachers ct JOIN enrollments e ON e.class_id = ct.class_id AND e.status = 'active' WHERE ct.teacher_id = ?", [teacherId]),
    pool.execute("SELECT COUNT(*) AS total FROM homework WHERE teacher_id = ? AND due_date >= CURRENT_DATE", [teacherId])
  ]);
  res.json({ classes: Number(classes[0].total), students: Number(students[0].total), upcomingHomework: Number(homework[0].total) });
}));

router.get("/classes", asyncRoute(async function (req, res) {
  const teacherId = await teacherIdForUser(req.session.user.id);
  if (!teacherId) return res.status(403).json({ error: "No active teacher profile is linked to this account." });
  const [rows] = await pool.execute(
    "SELECT DISTINCT c.id, c.name, c.academic_year, c.room, c.capacity, co.name AS course_name, co.grade_level, (SELECT COUNT(*) FROM enrollments e WHERE e.class_id = c.id AND e.status = 'active') AS student_count FROM class_teachers ct JOIN classes c ON c.id = ct.class_id JOIN courses co ON co.id = c.course_id WHERE ct.teacher_id = ? AND c.is_active = 1 ORDER BY c.academic_year DESC, co.grade_level, c.name",
    [teacherId]
  );
  res.json({ classes: rows });
}));

router.get("/classes/:classId/subjects", asyncRoute(async function (req, res) {
  const teacherId = await teacherIdForUser(req.session.user.id);
  const classId = id(req.params.classId);
  if (!teacherId || !classId) return res.status(400).json({ error: "Invalid class." });
  const [rows] = await pool.execute(
    "SELECT s.id, s.code, s.name, ct.day_of_week, ct.starts_at, ct.ends_at, ct.room FROM class_teachers ct JOIN subjects s ON s.id = ct.subject_id WHERE ct.teacher_id = ? AND ct.class_id = ? ORDER BY s.name",
    [teacherId, classId]
  );
  if (!rows.length) return res.status(403).json({ error: "This class is not assigned to you." });
  res.json({ subjects: rows });
}));

router.get("/classes/:classId/students", asyncRoute(async function (req, res) {
  const teacherId = await teacherIdForUser(req.session.user.id);
  const classId = id(req.params.classId);
  if (!teacherId || !classId) return res.status(400).json({ error: "Invalid class." });
  const [assigned] = await assignedClass(teacherId, classId);
  if (!assigned.length) return res.status(403).json({ error: "This class is not assigned to you." });
  const [rows] = await pool.execute(
    "SELECT s.id, s.student_code, s.full_name, s.email, s.status, e.academic_year FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' ORDER BY s.full_name",
    [classId]
  );
  res.json({ students: rows });
}));

router.get("/classes/:classId/attendance", asyncRoute(async function (req, res) {
  const teacherId = await teacherIdForUser(req.session.user.id);
  const classId = id(req.params.classId);
  const subjectId = id(req.query.subjectId);
  const attendanceDate = date(String(req.query.date || ""));
  if (!teacherId || !classId || !subjectId || !attendanceDate) return res.status(400).json({ error: "Choose a class, subject, and valid date." });
  const [assigned] = await assignedClass(teacherId, classId, subjectId);
  if (!assigned.length) return res.status(403).json({ error: "This class subject is not assigned to you." });
  const [rows] = await pool.execute(
    "SELECT s.id AS student_id, s.student_code, s.full_name, a.status, a.notes FROM enrollments e JOIN students s ON s.id = e.student_id LEFT JOIN attendance a ON a.student_id = s.id AND a.subject_id = ? AND a.attendance_date = ? WHERE e.class_id = ? AND e.status = 'active' ORDER BY s.full_name",
    [subjectId, attendanceDate, classId]
  );
  res.json({ attendance: rows });
}));

router.post("/classes/:classId/attendance", asyncRoute(async function (req, res) {
  const teacherId = await teacherIdForUser(req.session.user.id);
  const classId = id(req.params.classId);
  const subjectId = id(req.body.subjectId);
  const attendanceDate = date(String(req.body.date || ""));
  const records = req.body.records;
  const statusOptions = ["present", "absent", "late", "excused"];
  if (!teacherId || !classId || !subjectId || !attendanceDate || !Array.isArray(records) || !records.length || records.length > 100) {
    return res.status(400).json({ error: "Submit attendance for 1–100 students with a class, subject, and valid date." });
  }
  const [assigned] = await assignedClass(teacherId, classId, subjectId);
  if (!assigned.length) return res.status(403).json({ error: "This class subject is not assigned to you." });
  const seen = new Set();
  for (const record of records) {
    const studentId = id(record.studentId);
    if (!studentId || seen.has(studentId) || !statusOptions.includes(record.status)) {
      return res.status(400).json({ error: "Each student needs a unique ID and valid attendance status." });
    }
    seen.add(studentId);
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [enrolled] = await connection.execute(
      "SELECT student_id FROM enrollments WHERE class_id = ? AND status = 'active' AND student_id IN (" + Array.from(seen).map(function () { return "?"; }).join(",") + ") FOR UPDATE",
      [classId].concat(Array.from(seen))
    );
    if (enrolled.length !== seen.size) {
      await connection.rollback();
      return res.status(400).json({ error: "Every student must be actively enrolled in this class." });
    }
    for (const record of records) {
      await connection.execute(
        "INSERT INTO attendance (student_id, subject_id, attendance_date, status, notes, marked_by) VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE status = VALUES(status), notes = VALUES(notes), marked_by = VALUES(marked_by)",
        [id(record.studentId), subjectId, attendanceDate, record.status, text(record.notes, 500) || null, req.session.user.id]
      );
    }
    await connection.commit();
    res.json({ saved: records.length });
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}));

router.post("/grades", asyncRoute(async function (req, res) {
  const teacherId = await teacherIdForUser(req.session.user.id);
  const studentId = id(req.body.studentId);
  const subjectId = id(req.body.subjectId);
  const classId = id(req.body.classId);
  const scoreValue = Number(req.body.score);
  const score = Number.isFinite(scoreValue) && scoreValue >= 0 && scoreValue <= 100000000
    ? Math.round(scoreValue * 100) / 100 : NaN;
  const maxScore = amount(req.body.maxScore);
  const type = req.body.type;
  const title = text(req.body.title, 160);
  if (!teacherId || !studentId || !subjectId || !classId || !title || !maxScore || !Number.isFinite(score) ||
      score < 0 || score > maxScore || !["exam", "quiz", "homework", "project"].includes(type)) {
    return res.status(400).json({ error: "Enter a valid student, class, subject, assessment type, title, and score." });
  }
  const [assigned] = await assignedClass(teacherId, classId, subjectId);
  if (!assigned.length) return res.status(403).json({ error: "This class subject is not assigned to you." });
  const [enrolled] = await pool.execute("SELECT id FROM enrollments WHERE student_id = ? AND class_id = ? AND status = 'active'", [studentId, classId]);
  if (!enrolled.length) return res.status(400).json({ error: "Student is not actively enrolled in this class." });
  const [result] = await pool.execute(
    "INSERT INTO grades (student_id, subject_id, grade_type, title, score, max_score, feedback, recorded_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    [studentId, subjectId, type, title, Number(req.body.score), maxScore, text(req.body.feedback, 1000) || null, req.session.user.id]
  );
  res.status(201).json({ id: result.insertId });
}));

router.get("/classes/:classId/homework", asyncRoute(async function (req, res) {
  const teacherId = await teacherIdForUser(req.session.user.id);
  const classId = id(req.params.classId);
  if (!teacherId || !classId) return res.status(400).json({ error: "Invalid class." });
  const [assigned] = await assignedClass(teacherId, classId);
  if (!assigned.length) return res.status(403).json({ error: "This class is not assigned to you." });
  const [rows] = await pool.execute(
    "SELECT h.id, h.subject_id, s.name AS subject_name, h.title, h.description, h.due_date, h.max_score, h.created_at FROM homework h JOIN subjects s ON s.id = h.subject_id JOIN class_teachers ct ON ct.subject_id = h.subject_id AND ct.class_id = ? AND ct.teacher_id = h.teacher_id WHERE h.teacher_id = ? ORDER BY h.due_date DESC",
    [classId, teacherId]
  );
  res.json({ homework: rows });
}));

router.post("/homework", asyncRoute(async function (req, res) {
  const teacherId = await teacherIdForUser(req.session.user.id);
  const classId = id(req.body.classId);
  const subjectId = id(req.body.subjectId);
  const title = text(req.body.title, 160);
  const description = text(req.body.description, 5000);
  const dueDate = date(String(req.body.dueDate || ""));
  const maxScore = amount(req.body.maxScore || 100);
  if (!teacherId || !classId || !subjectId || !title || !dueDate || !maxScore) {
    return res.status(400).json({ error: "Enter a class, assigned subject, title, due date, and maximum score." });
  }
  const [assigned] = await assignedClass(teacherId, classId, subjectId);
  if (!assigned.length) return res.status(403).json({ error: "This class subject is not assigned to you." });
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [homework] = await connection.execute(
      "INSERT INTO homework (subject_id, teacher_id, title, description, due_date, max_score) VALUES (?, ?, ?, ?, ?, ?)",
      [subjectId, teacherId, title, description || null, dueDate, maxScore]
    );
    const [students] = await connection.execute("SELECT student_id FROM enrollments WHERE class_id = ? AND status = 'active'", [classId]);
    for (const student of students) {
      await connection.execute("INSERT INTO homework_results (homework_id, student_id) VALUES (?, ?)", [homework.insertId, student.student_id]);
    }
    await connection.commit();
    res.status(201).json({ id: homework.insertId, assignedStudents: students.length });
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}));

router.put("/homework/:homeworkId/results/:studentId", asyncRoute(async function (req, res) {
  const teacherId = await teacherIdForUser(req.session.user.id);
  const homeworkId = id(req.params.homeworkId);
  const studentId = id(req.params.studentId);
  const score = req.body.score === "" || req.body.score == null ? null : Number(req.body.score);
  const feedback = text(req.body.feedback, 1000);
  if (!teacherId || !homeworkId || !studentId || (score !== null && (!Number.isFinite(score) || score < 0))) {
    return res.status(400).json({ error: "Enter a valid homework result." });
  }
  const [rows] = await pool.execute(
    "SELECT h.max_score, hr.id FROM homework h JOIN homework_results hr ON hr.homework_id = h.id WHERE h.id = ? AND h.teacher_id = ? AND hr.student_id = ?",
    [homeworkId, teacherId, studentId]
  );
  if (!rows.length) return res.status(404).json({ error: "Assigned homework result not found." });
  if (score !== null && score > Number(rows[0].max_score)) return res.status(400).json({ error: "Score cannot exceed the homework maximum." });
  await pool.execute(
    "UPDATE homework_results SET score = ?, feedback = ?, status = ? WHERE id = ?",
    [score, feedback || null, score === null ? "submitted" : "graded", rows[0].id]
  );
  res.json({ saved: true });
}));

module.exports = router;
