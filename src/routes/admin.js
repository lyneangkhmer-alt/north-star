"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const bcrypt = require("bcryptjs");
const express = require("express");
const pool = require("../db");
const { asyncRoute, requireRole } = require("../middleware");
const { amount, date, email, id, month, temporaryPassword, text } = require("../validation");

const router = express.Router();
router.use(requireRole("admin"));

function studentCode() {
  return "STU-" + new Date().getFullYear() + "-" + crypto.randomBytes(4).toString("hex").toUpperCase();
}

function applicationNumber(value) {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 0;
}

function sqlDate(value) {
  return date(String(value || ""));
}

router.get("/dashboard", asyncRoute(async function (req, res) {
  const [[students], [teachers], [classes], [applications], [finance]] = await Promise.all([
    pool.query("SELECT COUNT(*) AS total, SUM(status = 'active') AS active FROM students"),
    pool.query("SELECT COUNT(*) AS total FROM teachers WHERE is_active = 1"),
    pool.query("SELECT COUNT(*) AS total FROM classes WHERE is_active = 1"),
    pool.query("SELECT COUNT(*) AS total, SUM(status = 'pending') AS pending, SUM(status = 'approved') AS approved, SUM(submitted_at >= DATE_SUB(CURRENT_DATE, INTERVAL 30 DAY)) AS recent FROM applications"),
    pool.query("SELECT COALESCE((SELECT SUM(amount) FROM income), 0) AS income, COALESCE((SELECT SUM(amount) FROM expenses), 0) AS expenses")
  ]);
  const totalIncome = Number(finance[0].income);
  const totalExpenses = Number(finance[0].expenses);
  res.json({
    students: Number(students[0].total),
    activeStudents: Number(students[0].active || 0),
    teachers: Number(teachers[0].total),
    classes: Number(classes[0].total),
    applications: Number(applications[0].total),
    pendingApplications: Number(applications[0].pending || 0),
    approvedApplications: Number(applications[0].approved || 0),
    recentApplications: Number(applications[0].recent || 0),
    income: totalIncome,
    expenses: totalExpenses,
    balance: totalIncome - totalExpenses
  });
}));

router.get("/reports/trend", asyncRoute(async function (req, res) {
  const count = Number(req.query.months || 6);
  if (!Number.isInteger(count) || count < 1 || count > 24) return res.status(400).json({ error: "Choose between 1 and 24 months." });
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - count + 1, 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  const startDate = start.toISOString().slice(0, 10);
  const endDate = end.toISOString().slice(0, 10);
  const [[income], [expenses]] = await Promise.all([
    pool.execute("SELECT DATE_FORMAT(income_date, '%Y-%m') AS month, SUM(amount) AS total FROM income WHERE income_date >= ? AND income_date < ? GROUP BY month", [startDate, endDate]),
    pool.execute("SELECT DATE_FORMAT(expense_date, '%Y-%m') AS month, SUM(amount) AS total FROM expenses WHERE expense_date >= ? AND expense_date < ? GROUP BY month", [startDate, endDate])
  ]);
  const incomeByMonth = new Map(income.map(function (row) { return [row.month, Number(row.total)]; }));
  const expensesByMonth = new Map(expenses.map(function (row) { return [row.month, Number(row.total)]; }));
  const months = [];
  for (let offset = 0; offset < count; offset++) {
    const dateValue = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + offset, 1));
    const key = dateValue.toISOString().slice(0, 7);
    months.push({ month: key, income: incomeByMonth.get(key) || 0, expenses: expensesByMonth.get(key) || 0 });
  }
  res.json({ months });
}));

router.get("/courses", asyncRoute(async function (req, res) {
  const [rows] = await pool.query("SELECT id, name, grade_level, tuition_fee, is_active FROM courses ORDER BY grade_level, name");
  res.json({ courses: rows });
}));

router.post("/courses", asyncRoute(async function (req, res) {
  const name = text(req.body.name, 120);
  const gradeLevel = text(req.body.gradeLevel, 40);
  const fee = Number(req.body.tuitionFee);
  if (!name || !gradeLevel || !Number.isFinite(fee) || fee < 0 || fee > 1000000) {
    return res.status(400).json({ error: "Enter a course name, grade level, and valid tuition fee." });
  }
  const [result] = await pool.execute("INSERT INTO courses (name, description, grade_level, tuition_fee) VALUES (?, ?, ?, ?)", [
    name, text(req.body.description, 2000) || null, gradeLevel, fee
  ]);
  res.status(201).json({ id: result.insertId });
}));

router.get("/classes", asyncRoute(async function (req, res) {
  const [rows] = await pool.query(
    "SELECT c.id, c.name, c.academic_year, c.room, c.capacity, c.course_id, co.name AS course_name, co.grade_level, (SELECT COUNT(*) FROM enrollments e WHERE e.class_id = c.id AND e.status = 'active') AS student_count FROM classes c JOIN courses co ON co.id = c.course_id WHERE c.is_active = 1 ORDER BY c.academic_year DESC, co.grade_level, c.name"
  );
  res.json({ classes: rows });
}));

router.post("/classes", asyncRoute(async function (req, res) {
  const courseId = id(req.body.courseId);
  const name = text(req.body.name, 100);
  const academicYear = text(req.body.academicYear, 20);
  const capacity = Number(req.body.capacity || 40);
  if (!courseId || !name || !/^\d{4}-\d{4}$/.test(academicYear) || !Number.isInteger(capacity) || capacity < 1 || capacity > 500) {
    return res.status(400).json({ error: "Enter a course, class name, academic year (YYYY-YYYY), and capacity." });
  }
  const [result] = await pool.execute(
    "INSERT INTO classes (course_id, name, academic_year, room, capacity) VALUES (?, ?, ?, ?, ?)",
    [courseId, name, academicYear, text(req.body.room, 40) || null, capacity]
  );
  res.status(201).json({ id: result.insertId });
}));

router.get("/subjects", asyncRoute(async function (req, res) {
  const [rows] = await pool.query(
    "SELECT s.id, s.code, s.name, s.course_id, c.name AS course_name FROM subjects s JOIN courses c ON c.id = s.course_id ORDER BY c.grade_level, s.name"
  );
  res.json({ subjects: rows });
}));

router.post("/subjects", asyncRoute(async function (req, res) {
  const courseId = id(req.body.courseId);
  const name = text(req.body.name, 120);
  const code = text(req.body.code, 30).toUpperCase();
  if (!courseId || !name || !/^[A-Z0-9-]+$/.test(code)) {
    return res.status(400).json({ error: "Choose a course and enter a subject name and code." });
  }
  const [result] = await pool.execute(
    "INSERT INTO subjects (course_id, code, name, description) VALUES (?, ?, ?, ?)",
    [courseId, code, name, text(req.body.description, 2000) || null]
  );
  res.status(201).json({ id: result.insertId });
}));

router.get("/classes/:classId/teaching", asyncRoute(async function (req, res) {
  const classId = id(req.params.classId);
  if (!classId) return res.status(400).json({ error: "Invalid class." });
  const [rows] = await pool.execute(
    "SELECT ct.teacher_id, t.full_name AS teacher_name, ct.subject_id, s.name AS subject_name, ct.day_of_week, ct.starts_at, ct.ends_at, ct.room FROM class_teachers ct JOIN teachers t ON t.id = ct.teacher_id JOIN subjects s ON s.id = ct.subject_id WHERE ct.class_id = ? ORDER BY s.name",
    [classId]
  );
  res.json({ assignments: rows });
}));

router.post("/classes/:classId/teaching", asyncRoute(async function (req, res) {
  const classId = id(req.params.classId);
  const teacherId = id(req.body.teacherId);
  const subjectId = id(req.body.subjectId);
  const dayOfWeek = req.body.dayOfWeek === "" || req.body.dayOfWeek == null ? null : Number(req.body.dayOfWeek);
  const startsAt = text(req.body.startsAt, 8);
  const endsAt = text(req.body.endsAt, 8);
  if (!classId || !teacherId || !subjectId ||
      (dayOfWeek !== null && (!Number.isInteger(dayOfWeek) || dayOfWeek < 1 || dayOfWeek > 7)) ||
      (startsAt && !/^\d{2}:\d{2}$/.test(startsAt)) || (endsAt && !/^\d{2}:\d{2}$/.test(endsAt))) {
    return res.status(400).json({ error: "Choose a class, teacher, subject, and valid optional schedule." });
  }
  const [valid] = await pool.execute(
    "SELECT c.id FROM classes c JOIN teachers t ON t.id = ? AND t.is_active = 1 JOIN subjects s ON s.id = ? AND s.course_id = c.course_id WHERE c.id = ?",
    [teacherId, subjectId, classId]
  );
  if (!valid.length) return res.status(400).json({ error: "The selected subject must belong to this class's course and the teacher must be active." });
  await pool.execute(
    "INSERT INTO class_teachers (class_id, teacher_id, subject_id, day_of_week, starts_at, ends_at, room) VALUES (?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE day_of_week = VALUES(day_of_week), starts_at = VALUES(starts_at), ends_at = VALUES(ends_at), room = VALUES(room)",
    [classId, teacherId, subjectId, dayOfWeek, startsAt || null, endsAt || null, text(req.body.room, 40) || null]
  );
  res.status(201).json({ assigned: true });
}));

router.get("/applications", asyncRoute(async function (req, res) {
  const status = ["pending", "approved", "rejected"].includes(req.query.status) ? req.query.status : "";
  const search = text(req.query.search, 120);
  const clauses = [];
  const params = [];
  if (status) { clauses.push("a.status = ?"); params.push(status); }
  if (search) { clauses.push("(a.full_name LIKE ? OR a.registration_no LIKE ? OR a.email LIKE ?)"); params.push("%" + search + "%", "%" + search + "%", "%" + search + "%"); }
  const where = clauses.length ? " WHERE " + clauses.join(" AND ") : "";
  const [rows] = await pool.execute(
    "SELECT a.id, a.registration_no, a.full_name, a.email, a.phone, a.status, a.submitted_at, a.course_id, c.name AS course_name, c.grade_level FROM applications a JOIN courses c ON c.id = a.course_id" + where + " ORDER BY a.submitted_at DESC LIMIT 500",
    params
  );
  res.json({ applications: rows });
}));

router.get("/applications/:applicationId", asyncRoute(async function (req, res) {
  const applicationId = applicationNumber(req.params.applicationId);
  if (!applicationId) return res.status(400).json({ error: "Invalid application." });
  const [rows] = await pool.execute(
    "SELECT a.*, c.name AS course_name, c.grade_level FROM applications a JOIN courses c ON c.id = a.course_id WHERE a.id = ?",
    [applicationId]
  );
  if (!rows.length) return res.status(404).json({ error: "Application not found." });
  const [history] = await pool.execute(
    "SELECT h.previous_status, h.new_status, h.note, h.created_at, u.email AS reviewed_by FROM registration_history h LEFT JOIN users u ON u.id = h.actor_user_id WHERE h.application_id = ? ORDER BY h.created_at DESC",
    [applicationId]
  );
  res.json({ application: rows[0], history: history });
}));

router.get("/applications/:applicationId/photo", asyncRoute(async function (req, res) {
  const applicationId = applicationNumber(req.params.applicationId);
  const [rows] = await pool.execute("SELECT photo_key FROM applications WHERE id = ?", [applicationId]);
  if (!rows.length || !rows[0].photo_key) return res.status(404).json({ error: "Photo not found." });
  const file = path.resolve(__dirname, "..", "..", "uploads", "private", rows[0].photo_key);
  if (!file.startsWith(path.resolve(__dirname, "..", "..", "uploads", "private") + path.sep)) {
    return res.status(400).json({ error: "Invalid photo reference." });
  }
  res.type(path.extname(file)).set("Cache-Control", "private, no-store").sendFile(file, function (error) {
    if (error && !res.headersSent) res.status(error.statusCode === 404 ? 404 : 500).json({ error: "Could not read the student photo." });
  });
}));

router.post("/applications/:applicationId/decision", asyncRoute(async function (req, res) {
  const applicationId = applicationNumber(req.params.applicationId);
  const decision = req.body.decision;
  const classId = id(req.body.classId);
  const note = text(req.body.note, 500);
  if (!applicationId || !["approved", "rejected"].includes(decision) || (decision === "approved" && !classId)) {
    return res.status(400).json({ error: "Choose approve or reject; approving also requires a class." });
  }
  const connection = await pool.getConnection();
  let temporary = null;
  try {
    await connection.beginTransaction();
    const [applications] = await connection.execute("SELECT * FROM applications WHERE id = ? FOR UPDATE", [applicationId]);
    const application = applications[0];
    if (!application) {
      await connection.rollback();
      return res.status(404).json({ error: "Application not found." });
    }
    if (application.status !== "pending") {
      await connection.rollback();
      return res.status(409).json({ error: "This application has already been reviewed." });
    }
    let studentId = null;
    if (decision === "approved") {
      const [classes] = await connection.execute(
        "SELECT c.id, c.course_id, c.academic_year, c.capacity, (SELECT COUNT(*) FROM enrollments e WHERE e.class_id = c.id AND e.status = 'active') AS student_count FROM classes c WHERE c.id = ? AND c.is_active = 1 FOR UPDATE",
        [classId]
      );
      if (!classes.length || Number(classes[0].course_id) !== Number(application.course_id) || Number(classes[0].student_count) >= Number(classes[0].capacity)) {
        await connection.rollback();
        return res.status(400).json({ error: "Choose an active class for this course with available places." });
      }
      temporary = temporaryPassword();
      const passwordHash = await bcrypt.hash(temporary, 12);
      const [userResult] = await connection.execute(
        "INSERT INTO users (email, password_hash, role, must_change_password) VALUES (?, ?, 'student', 1)",
        [application.email, passwordHash]
      );
      const [studentResult] = await connection.execute(
        "INSERT INTO students (user_id, application_id, student_code, full_name, gender, date_of_birth, phone, email, address, course_id, photo_key, enrolled_on) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_DATE)",
        [userResult.insertId, application.id, studentCode(), application.full_name, application.gender, application.date_of_birth, application.phone, application.email, application.address, application.course_id, application.photo_key]
      );
      studentId = studentResult.insertId;
      await connection.execute(
        "INSERT INTO parents (student_id, full_name, phone, relationship) VALUES (?, ?, ?, 'Guardian')",
        [studentId, application.guardian_name, application.guardian_phone]
      );
      await connection.execute(
        "INSERT INTO enrollments (student_id, class_id, academic_year, starts_on) VALUES (?, ?, ?, CURRENT_DATE)",
        [studentId, classId, classes[0].academic_year]
      );
    }
    await connection.execute("UPDATE applications SET status = ?, reviewed_at = CURRENT_TIMESTAMP WHERE id = ?", [decision, application.id]);
    await connection.execute(
      "INSERT INTO registration_history (application_id, actor_user_id, previous_status, new_status, note) VALUES (?, ?, 'pending', ?, ?)",
      [application.id, req.session.user.id, decision, note || null]
    );
    await connection.commit();
    res.json({
      status: decision,
      studentId: studentId,
      temporaryPassword: temporary,
      message: decision === "approved" ? "Student account created. Copy the temporary password now; it will not be shown again." : "Application rejected."
    });
  } catch (error) {
    await connection.rollback();
    if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ error: "An account already uses this applicant's email." });
    throw error;
  } finally {
    connection.release();
  }
}));

router.get("/students", asyncRoute(async function (req, res) {
  const search = text(req.query.search, 120);
  const classId = id(req.query.classId);
  const status = ["active", "inactive"].includes(req.query.status) ? req.query.status : "";
  const clauses = [];
  const params = [];
  if (search) { clauses.push("(s.full_name LIKE ? OR s.student_code LIKE ? OR s.email LIKE ?)"); params.push("%" + search + "%", "%" + search + "%", "%" + search + "%"); }
  if (classId) { clauses.push("e.class_id = ?"); params.push(classId); }
  if (status) { clauses.push("s.status = ?"); params.push(status); }
  const where = clauses.length ? " WHERE " + clauses.join(" AND ") : "";
  const [rows] = await pool.execute(
    "SELECT s.id, s.student_code, s.full_name, s.email, s.phone, s.status, c.name AS course_name, c.grade_level, cl.name AS class_name, p.full_name AS guardian_name, p.phone AS guardian_phone FROM students s JOIN courses c ON c.id = s.course_id LEFT JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' LEFT JOIN classes cl ON cl.id = e.class_id LEFT JOIN parents p ON p.student_id = s.id" + where + " ORDER BY s.full_name LIMIT 1000",
    params
  );
  res.json({ students: rows });
}));

router.get("/students/:studentId", asyncRoute(async function (req, res) {
  const studentId = id(req.params.studentId);
  if (!studentId) return res.status(400).json({ error: "Invalid student." });
  const [students] = await pool.execute(
    "SELECT s.*, c.name AS course_name, c.grade_level, cl.name AS class_name, e.academic_year, p.full_name AS guardian_name, p.relationship, p.phone AS guardian_phone, p.email AS guardian_email FROM students s JOIN courses c ON c.id = s.course_id LEFT JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' LEFT JOIN classes cl ON cl.id = e.class_id LEFT JOIN parents p ON p.student_id = s.id WHERE s.id = ?",
    [studentId]
  );
  if (!students.length) return res.status(404).json({ error: "Student not found." });
  const [payments] = await pool.execute(
    "SELECT id, amount, payment_date, tuition_month, method, reference, status FROM payments WHERE student_id = ? ORDER BY payment_date DESC LIMIT 100",
    [studentId]
  );
  res.json({ student: students[0], payments: payments });
}));

router.post("/students", asyncRoute(async function (req, res) {
  const fullName = text(req.body.fullName, 120);
  const studentEmail = email(req.body.email);
  const studentPhone = text(req.body.phone, 40);
  const address = text(req.body.address, 500);
  const dob = sqlDate(req.body.dateOfBirth);
  const dobValid = dob && dob <= new Date().toISOString().slice(0, 10);
  const gender = req.body.gender;
  const courseId = id(req.body.courseId);
  const classId = id(req.body.classId);
  const guardianName = text(req.body.guardianName, 120);
  const guardianPhone = text(req.body.guardianPhone, 40);
  if (!fullName || !studentEmail || !studentPhone || !address || !dobValid ||
      !["female", "male", "other", "prefer_not_to_say"].includes(gender) || !courseId || !guardianName || !guardianPhone) {
    return res.status(400).json({ error: "Complete all student, guardian, and course fields with valid values." });
  }
  const temporary = temporaryPassword();
  const hash = await bcrypt.hash(temporary, 12);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [user] = await connection.execute("INSERT INTO users (email, password_hash, role, must_change_password) VALUES (?, ?, 'student', 1)", [studentEmail, hash]);
    const [student] = await connection.execute(
      "INSERT INTO students (user_id, student_code, full_name, gender, date_of_birth, phone, email, address, course_id, enrolled_on) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_DATE)",
      [user.insertId, studentCode(), fullName, gender, dob, studentPhone, studentEmail, address, courseId]
    );
    await connection.execute("INSERT INTO parents (student_id, full_name, phone) VALUES (?, ?, ?)", [student.insertId, guardianName, guardianPhone]);
    if (classId) {
      const [classRows] = await connection.execute(
        "SELECT c.id, c.course_id, c.academic_year, c.capacity, (SELECT COUNT(*) FROM enrollments e WHERE e.class_id = c.id AND e.status = 'active') AS student_count FROM classes c WHERE c.id = ? AND c.is_active = 1 FOR UPDATE",
        [classId]
      );
      if (!classRows.length || Number(classRows[0].course_id) !== courseId ||
          Number(classRows[0].student_count) >= Number(classRows[0].capacity)) {
        throw Object.assign(new Error("Choose a class for the selected course with available capacity."), { status: 400 });
      }
      await connection.execute("INSERT INTO enrollments (student_id, class_id, academic_year, starts_on) VALUES (?, ?, ?, CURRENT_DATE)", [student.insertId, classId, classRows[0].academic_year]);
    }
    await connection.commit();
    res.status(201).json({ id: student.insertId, temporaryPassword: temporary });
  } catch (error) {
    await connection.rollback();
    if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ error: "An account already uses this email." });
    if (error.status) return res.status(error.status).json({ error: error.message });
    throw error;
  } finally {
    connection.release();
  }
}));

router.put("/students/:studentId", asyncRoute(async function (req, res) {
  const studentId = id(req.params.studentId);
  const fullName = text(req.body.fullName, 120);
  const studentEmail = email(req.body.email);
  const phone = text(req.body.phone, 40);
  const address = text(req.body.address, 500);
  const dob = sqlDate(req.body.dateOfBirth);
  if (!studentId || !fullName || !studentEmail || !phone || !address || !dob) {
    return res.status(400).json({ error: "Enter a valid student name, email, phone, address, and birth date." });
  }
  try {
    const [result] = await pool.execute(
      "UPDATE students s JOIN users u ON u.id = s.user_id SET s.full_name = ?, s.email = ?, s.phone = ?, s.address = ?, s.date_of_birth = ?, u.email = ? WHERE s.id = ?",
      [fullName, studentEmail, phone, address, dob, studentEmail, studentId]
    );
    if (!result.affectedRows) return res.status(404).json({ error: "Student account not found." });
    res.json({ updated: true });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ error: "That email is already in use." });
    throw error;
  }
}));

router.delete("/students/:studentId", asyncRoute(async function (req, res) {
  const studentId = id(req.params.studentId);
  if (!studentId) return res.status(400).json({ error: "Invalid student." });
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [students] = await connection.execute("SELECT user_id FROM students WHERE id = ? FOR UPDATE", [studentId]);
    if (!students.length) { await connection.rollback(); return res.status(404).json({ error: "Student not found." }); }
    await connection.execute("UPDATE students SET status = 'inactive' WHERE id = ?", [studentId]);
    if (students[0].user_id) await connection.execute("UPDATE users SET is_active = 0 WHERE id = ?", [students[0].user_id]);
    await connection.execute("UPDATE enrollments SET status = 'withdrawn', ends_on = CURRENT_DATE WHERE student_id = ? AND status = 'active'", [studentId]);
    await connection.commit();
    res.status(204).end();
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}));

router.put("/students/:studentId/class", asyncRoute(async function (req, res) {
  const studentId = id(req.params.studentId);
  const classId = id(req.body.classId);
  if (!studentId || !classId) return res.status(400).json({ error: "Select a student and class." });
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [studentRows] = await connection.execute("SELECT course_id FROM students WHERE id = ? AND status = 'active' FOR UPDATE", [studentId]);
    const [classRows] = await connection.execute(
      "SELECT c.id, c.course_id, c.academic_year, c.capacity, (SELECT COUNT(*) FROM enrollments e WHERE e.class_id = c.id AND e.status = 'active') AS student_count FROM classes c WHERE c.id = ? AND c.is_active = 1 FOR UPDATE",
      [classId]
    );
    if (!studentRows.length || !classRows.length || Number(studentRows[0].course_id) !== Number(classRows[0].course_id) ||
        Number(classRows[0].student_count) >= Number(classRows[0].capacity)) {
      await connection.rollback();
      return res.status(400).json({ error: "Choose an active class for the student's course with available capacity." });
    }
    await connection.execute("UPDATE enrollments SET status = 'withdrawn', ends_on = CURRENT_DATE WHERE student_id = ? AND status = 'active'", [studentId]);
    await connection.execute(
      "INSERT INTO enrollments (student_id, class_id, academic_year, starts_on) VALUES (?, ?, ?, CURRENT_DATE) ON DUPLICATE KEY UPDATE class_id = VALUES(class_id), status = 'active', starts_on = CURRENT_DATE, ends_on = NULL",
      [studentId, classId, classRows[0].academic_year]
    );
    await connection.commit();
    res.json({ assigned: true });
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}));

router.get("/teachers", asyncRoute(async function (req, res) {
  const [rows] = await pool.query(
    "SELECT t.id, t.full_name, t.email, t.phone, t.subject_specialization, t.salary, t.hired_on, t.is_active, (SELECT COUNT(DISTINCT ct.class_id) FROM class_teachers ct WHERE ct.teacher_id = t.id) AS class_count FROM teachers t ORDER BY t.full_name"
  );
  res.json({ teachers: rows });
}));

router.post("/teachers", asyncRoute(async function (req, res) {
  const fullName = text(req.body.fullName, 120);
  const teacherEmail = email(req.body.email);
  const phone = text(req.body.phone, 40);
  const specialization = text(req.body.subjectSpecialization, 120);
  const salary = Number(req.body.salary || 0);
  if (!fullName || !teacherEmail || !specialization || !Number.isFinite(salary) || salary < 0 || salary > 10000000) {
    return res.status(400).json({ error: "Enter a valid name, email, subject, and salary." });
  }
  const temporary = temporaryPassword();
  const hash = await bcrypt.hash(temporary, 12);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [user] = await connection.execute("INSERT INTO users (email, password_hash, role, must_change_password) VALUES (?, ?, 'teacher', 1)", [teacherEmail, hash]);
    const [teacher] = await connection.execute(
      "INSERT INTO teachers (user_id, full_name, email, phone, subject_specialization, salary, hired_on) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [user.insertId, fullName, teacherEmail, phone || null, specialization, salary, sqlDate(req.body.hiredOn) || null]
    );
    await connection.commit();
    res.status(201).json({ id: teacher.insertId, temporaryPassword: temporary });
  } catch (error) { await connection.rollback(); if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ error: "An account already uses this email." }); throw error; }
  finally { connection.release(); }
}));

router.put("/teachers/:teacherId", asyncRoute(async function (req, res) {
  const teacherId = id(req.params.teacherId);
  const fullName = text(req.body.fullName, 120);
  const teacherEmail = email(req.body.email);
  const specialization = text(req.body.subjectSpecialization, 120);
  const phone = text(req.body.phone, 40);
  const salary = Number(req.body.salary);
  if (!teacherId || !fullName || !teacherEmail || !specialization || !Number.isFinite(salary) || salary < 0) {
    return res.status(400).json({ error: "Enter valid teacher details and salary." });
  }
  try {
    const [result] = await pool.execute(
      "UPDATE teachers t LEFT JOIN users u ON u.id = t.user_id SET t.full_name = ?, t.email = ?, t.phone = ?, t.subject_specialization = ?, t.salary = ?, t.hired_on = ?, u.email = ? WHERE t.id = ?",
      [fullName, teacherEmail, phone || null, specialization, salary, sqlDate(req.body.hiredOn) || null, teacherEmail, teacherId]
    );
    if (!result.affectedRows) return res.status(404).json({ error: "Teacher not found." });
    res.json({ updated: true });
  } catch (error) { if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ error: "That email is already in use." }); throw error; }
}));

router.delete("/teachers/:teacherId", asyncRoute(async function (req, res) {
  const teacherId = id(req.params.teacherId);
  if (!teacherId) return res.status(400).json({ error: "Invalid teacher." });
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute("SELECT user_id FROM teachers WHERE id = ? FOR UPDATE", [teacherId]);
    if (!rows.length) { await connection.rollback(); return res.status(404).json({ error: "Teacher not found." }); }
    await connection.execute("UPDATE teachers SET is_active = 0 WHERE id = ?", [teacherId]);
    if (rows[0].user_id) await connection.execute("UPDATE users SET is_active = 0 WHERE id = ?", [rows[0].user_id]);
    await connection.commit();
    res.status(204).end();
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}));

router.get("/finance/:kind", asyncRoute(async function (req, res) {
  if (!["income", "expenses", "payments"].includes(req.params.kind)) return res.status(404).json({ error: "Unknown financial record type." });
  const limits = { income: "SELECT i.*, u.email AS recorded_by FROM income i JOIN users u ON u.id = i.recorded_by ORDER BY i.income_date DESC LIMIT 1000", expenses: "SELECT e.*, t.full_name AS teacher_name FROM expenses e LEFT JOIN teachers t ON t.id = e.teacher_id ORDER BY e.expense_date DESC LIMIT 1000", payments: "SELECT p.*, s.student_code, s.full_name FROM payments p JOIN students s ON s.id = p.student_id ORDER BY p.payment_date DESC LIMIT 1000" };
  const [rows] = await pool.query(limits[req.params.kind]);
  res.json({ [req.params.kind]: rows });
}));

router.post("/payments", asyncRoute(async function (req, res) {
  const studentId = id(req.body.studentId);
  const paid = amount(req.body.amount);
  const paidOn = sqlDate(req.body.paymentDate);
  const tuitionMonth = month(req.body.tuitionMonth);
  const method = req.body.method;
  if (!studentId || !paid || !paidOn || !tuitionMonth ||
      !["cash", "bank_transfer", "card", "mobile_payment", "cheque", "other"].includes(method)) {
    return res.status(400).json({ error: "Enter a student, positive amount, payment date, tuition month, and valid method." });
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [students] = await connection.execute(
      "SELECT s.id, s.full_name, c.tuition_fee FROM students s JOIN courses c ON c.id = s.course_id WHERE s.id = ? AND s.status = 'active' FOR UPDATE",
      [studentId]
    );
    if (!students.length) { await connection.rollback(); return res.status(404).json({ error: "Active student not found." }); }
    const [paidRows] = await connection.execute(
      "SELECT COALESCE(SUM(amount), 0) AS total FROM payments WHERE student_id = ? AND tuition_month = ? AND status = 'completed' FOR UPDATE",
      [studentId, tuitionMonth]
    );
    const outstanding = Math.max(0, Number(students[0].tuition_fee) - Number(paidRows[0].total));
    if (paid > outstanding) {
      await connection.rollback();
      return res.status(400).json({ error: "Payment exceeds this month's outstanding tuition of " + outstanding.toFixed(2) + "." });
    }
    const [payment] = await connection.execute(
      "INSERT INTO payments (student_id, amount, payment_date, tuition_month, method, reference, recorded_by) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [studentId, paid, paidOn, tuitionMonth, method, text(req.body.reference, 100) || null, req.session.user.id]
    );
    await connection.execute(
      "INSERT INTO income (payment_id, category, description, amount, income_date, recorded_by) VALUES (?, 'tuition', ?, ?, ?, ?)",
      [payment.insertId, "Tuition · " + students[0].full_name, paid, paidOn, req.session.user.id]
    );
    await connection.commit();
    res.status(201).json({ id: payment.insertId, outstanding: outstanding - paid });
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}));

router.post("/income", asyncRoute(async function (req, res) {
  const category = req.body.category;
  const description = text(req.body.description, 200);
  const value = amount(req.body.amount);
  const incomeDate = sqlDate(req.body.date);
  if (!["registration", "donation", "grant", "other"].includes(category) || !description || !value || !incomeDate) {
    return res.status(400).json({ error: "Enter a valid non-tuition income category, description, amount, and date." });
  }
  const [result] = await pool.execute(
    "INSERT INTO income (category, description, amount, income_date, recorded_by) VALUES (?, ?, ?, ?, ?)",
    [category, description, value, incomeDate, req.session.user.id]
  );
  res.status(201).json({ id: result.insertId });
}));

router.post("/expenses", asyncRoute(async function (req, res) {
  const category = req.body.category;
  const description = text(req.body.description, 200);
  const value = amount(req.body.amount);
  const expenseDate = sqlDate(req.body.date);
  const teacherId = id(req.body.teacherId) || null;
  if (!["salary", "utilities", "supplies", "rent", "maintenance", "equipment", "other"].includes(category) ||
      !description || !value || !expenseDate || (category === "salary" && !teacherId)) {
    return res.status(400).json({ error: "Enter a valid expense category, description, amount, date, and teacher for salary expenses." });
  }
  const [result] = await pool.execute(
    "INSERT INTO expenses (teacher_id, category, description, amount, expense_date, recorded_by) VALUES (?, ?, ?, ?, ?, ?)",
    [teacherId, category, description, value, expenseDate, req.session.user.id]
  );
  res.status(201).json({ id: result.insertId });
}));

router.get("/reports/monthly", asyncRoute(async function (req, res) {
  const selectedMonth = month(req.query.month);
  if (!selectedMonth) return res.status(400).json({ error: "Choose a month using YYYY-MM." });
  const monthEnd = new Date(Date.UTC(Number(selectedMonth.slice(0, 4)), Number(selectedMonth.slice(5, 7)), 1)).toISOString().slice(0, 10);
  const [[income], [expenses], [payments], [unpaid]] = await Promise.all([
    pool.execute("SELECT COALESCE(SUM(amount),0) AS total FROM income WHERE income_date >= ? AND income_date < ?", [selectedMonth, monthEnd]),
    pool.execute("SELECT COALESCE(SUM(amount),0) AS total FROM expenses WHERE expense_date >= ? AND expense_date < ?", [selectedMonth, monthEnd]),
    pool.execute("SELECT COUNT(DISTINCT student_id) AS students, COALESCE(SUM(amount),0) AS total FROM payments WHERE tuition_month = ? AND status = 'completed'", [selectedMonth]),
    pool.execute("SELECT s.id, s.student_code, s.full_name, c.tuition_fee, COALESCE(SUM(p.amount),0) AS paid FROM students s JOIN courses c ON c.id = s.course_id LEFT JOIN payments p ON p.student_id = s.id AND p.tuition_month = ? AND p.status = 'completed' WHERE s.status = 'active' GROUP BY s.id, s.student_code, s.full_name, c.tuition_fee HAVING paid < c.tuition_fee ORDER BY (c.tuition_fee - paid) DESC", [selectedMonth])
  ]);
  const totalIncome = Number(income[0].total);
  const totalExpenses = Number(expenses[0].total);
  res.json({
    month: selectedMonth.slice(0, 7),
    income: totalIncome,
    expenses: totalExpenses,
    balance: totalIncome - totalExpenses,
    studentsPaid: Number(payments[0].students),
    tuitionCollected: Number(payments[0].total),
    unpaidStudents: unpaid.map(function (row) { return Object.assign({}, row, { outstanding: Math.max(0, Number(row.tuition_fee) - Number(row.paid)) }); })
  });
}));

router.get("/announcements", asyncRoute(async function (req, res) {
  const [rows] = await pool.query("SELECT id, title, body, audience, published_at FROM announcements ORDER BY published_at DESC LIMIT 100");
  res.json({ announcements: rows });
}));

router.get("/contact-messages", asyncRoute(async function (req, res) {
  const [rows] = await pool.query("SELECT id, full_name, email, message, created_at FROM contact_messages ORDER BY created_at DESC LIMIT 500");
  res.json({ messages: rows });
}));

router.post("/announcements", asyncRoute(async function (req, res) {
  const title = text(req.body.title, 180);
  const body = text(req.body.body, 5000);
  const audience = ["all", "students", "teachers"].includes(req.body.audience) ? req.body.audience : "";
  if (!title || !body || !audience) return res.status(400).json({ error: "Enter a title, message, and audience." });
  const [result] = await pool.execute(
    "INSERT INTO announcements (title, body, audience, published_by) VALUES (?, ?, ?, ?)",
    [title, body, audience, req.session.user.id]
  );
  res.status(201).json({ id: result.insertId });
}));

module.exports = router;
