"use strict";

require("dotenv").config();
const path = require("node:path");
const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const pool = require("./src/db");
const MySQLSessionStore = require("./src/session-store");
const { asyncRoute, csrfProtection, csrfToken } = require("./src/middleware");

const app = express();
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "127.0.0.1";
const publicDirectory = path.join(__dirname, "public");
const sessionSecret = process.env.SESSION_SECRET || "";

if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT must be a valid port number.");
if (sessionSecret.length < 32) throw new Error("Set SESSION_SECRET to a random value of at least 32 characters. See .env.example.");

if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'"],
      imgSrc: ["'self'", "data:"],
      fontSrc: ["'self'"],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"]
    }
  },
  crossOriginEmbedderPolicy: false,
  referrerPolicy: { policy: "same-origin" }
}));

app.use("/vendor/bootstrap", express.static(path.join(__dirname, "node_modules", "bootstrap", "dist"), { fallthrough: false, maxAge: "7d" }));
app.use("/vendor/bootstrap-icons", express.static(path.join(__dirname, "node_modules", "bootstrap-icons", "font"), { fallthrough: false, maxAge: "7d" }));
app.use("/vendor/chart.js", express.static(path.join(__dirname, "node_modules", "chart.js", "dist"), { fallthrough: false, maxAge: "7d" }));
app.use(express.static(publicDirectory, { index: "index.html", maxAge: process.env.NODE_ENV === "production" ? "1h" : 0 }));
app.get("/portal", function (req, res) { res.sendFile(path.join(publicDirectory, "portal.html")); });
app.get("/login", function (req, res) { res.sendFile(path.join(publicDirectory, "index.html")); });
app.get(["/home", "/about", "/courses", "/teachers", "/admission", "/registration", "/contact", "/student-status"], function (req, res) {
  const sections = { "/home": "home", "/about": "about", "/courses": "courses", "/teachers": "teachers", "/admission": "admission", "/registration": "registration", "/contact": "contact", "/student-status": "status" };
  res.redirect(302, "/#" + sections[req.path]);
});
app.get("/student-login", function (req, res) { res.redirect(302, "/login"); });

app.use(express.json({ limit: "64kb", strict: true }));
app.use(express.urlencoded({ extended: false, limit: "16kb" }));
app.use(session({
  name: "northstar.sid",
  secret: sessionSecret,
  store: new MySQLSessionStore(),
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 8 * 60 * 60 * 1000
  }
}));

app.use("/api", function (req, res, next) {
  res.set("Cache-Control", "no-store");
  next();
});
app.use("/api", csrfProtection);
app.get("/api/csrf", csrfToken);
app.get("/api/health", asyncRoute(async function (req, res) {
  await pool.query("SELECT 1");
  res.json({ status: "ok", database: "connected" });
}));

app.use("/api/auth", require("./src/routes/auth"));
app.use("/api/public", require("./src/routes/public"));
app.use("/api/admin", require("./src/routes/admin"));
app.use("/api/teacher", require("./src/routes/teacher"));
app.use("/api/student", require("./src/routes/student"));

app.use(function (req, res) {
  if (req.path.startsWith("/api/")) return res.status(404).json({ error: "API endpoint not found." });
  res.status(404).sendFile(path.join(publicDirectory, "404.html"), function (error) {
    if (error && !res.headersSent) res.status(404).send("Page not found.");
  });
});

app.use(function (error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({ error: "Request body must be valid JSON." });
  }
  if (error.name === "MulterError") {
    return res.status(error.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({
      error: error.code === "LIMIT_FILE_SIZE" ? "Photo exceeds the upload size limit." : "Invalid photo upload."
    });
  }
  if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ error: "A record with those details already exists." });
  if (error.code === "ER_NO_REFERENCED_ROW_2") return res.status(400).json({ error: "The selected related record does not exist." });
  console.error("Request failed:", error);
  res.status(error.status && error.status < 500 ? error.status : 500).json({
    error: error.status && error.status < 500 ? error.message : "The request could not be completed."
  });
});

const server = app.listen(port, host, function () {
  console.log("Northstar School Management listening at http://" + host + ":" + port);
});

async function shutdown() {
  server.close(async function () {
    await pool.end();
    process.exit(0);
  });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

module.exports = app;
