"use strict";

const crypto = require("node:crypto");
const bcrypt = require("bcryptjs");
const express = require("express");
const rateLimit = require("express-rate-limit");
const pool = require("../db");
const { asyncRoute, requireAuth } = require("../middleware");

const router = express.Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many sign-in attempts. Try again in 15 minutes." }
});

router.post("/login", loginLimiter, asyncRoute(async function (req, res) {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 1 || password.length > 200) {
    return res.status(400).json({ error: "Enter a valid email address and password." });
  }
  const [rows] = await pool.execute(
    "SELECT u.id, u.email, u.password_hash, u.role, u.is_active, u.must_change_password, s.full_name AS student_name, t.full_name AS teacher_name FROM users u LEFT JOIN students s ON s.user_id = u.id LEFT JOIN teachers t ON t.user_id = u.id WHERE u.email = ? LIMIT 1",
    [email]
  );
  const user = rows[0];
  const passwordOk = user ? await bcrypt.compare(password, user.password_hash) : await bcrypt.compare(password, "$2a$12$4r4C1Ur/DQ10NhKoeR9OTeVibXfMx/MV3yT2x5i2I2nB8iD06D.9e");
  if (!user || !user.is_active || !passwordOk) return res.status(401).json({ error: "Email or password is incorrect." });

  await new Promise(function (resolve, reject) {
    req.session.regenerate(function (error) { if (error) reject(error); else resolve(); });
  });
  req.session.user = { id: user.id, email: user.email, role: user.role, name: user.student_name || user.teacher_name || user.email };
  req.session.mustChangePassword = Boolean(user.must_change_password);
  req.session.csrfToken = crypto.randomBytes(32).toString("hex");
  await new Promise(function (resolve, reject) {
    req.session.save(function (error) { if (error) reject(error); else resolve(); });
  });
  res.json({
    user: req.session.user,
    mustChangePassword: req.session.mustChangePassword,
    csrfToken: req.session.csrfToken
  });
}));

router.get("/me", function (req, res) {
  if (!req.session.user) return res.status(401).json({ error: "Sign in to continue." });
  res.set("Cache-Control", "no-store").json({
    user: req.session.user,
    mustChangePassword: Boolean(req.session.mustChangePassword),
    csrfToken: req.session.csrfToken
  });
});

router.post("/logout", requireAuth, function (req, res, next) {
  req.session.destroy(function (error) {
    if (error) return next(error);
    res.clearCookie("northstar.sid", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
    res.status(204).end();
  });
});

router.post("/password", requireAuth, asyncRoute(async function (req, res) {
  const currentPassword = String(req.body.currentPassword || "");
  const newPassword = String(req.body.newPassword || "");
  if (newPassword.length < 12 || newPassword.length > 128 ||
      !/[a-z]/.test(newPassword) || !/[A-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
    return res.status(400).json({ error: "Use 12–128 characters with upper- and lowercase letters and a number." });
  }
  const [rows] = await pool.execute("SELECT password_hash FROM users WHERE id = ?", [req.session.user.id]);
  if (!rows.length) return res.status(401).json({ error: "Account is unavailable." });
  if (!req.session.mustChangePassword && !(await bcrypt.compare(currentPassword, rows[0].password_hash))) {
    return res.status(400).json({ error: "Current password is incorrect." });
  }
  const hash = await bcrypt.hash(newPassword, 12);
  await pool.execute("UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?", [hash, req.session.user.id]);
  req.session.mustChangePassword = false;
  res.json({ changed: true });
}));

module.exports = router;
