"use strict";

const crypto = require("node:crypto");

function csrfToken(req, res) {
  if (!req.session.csrfToken) req.session.csrfToken = crypto.randomBytes(32).toString("hex");
  res.set("Cache-Control", "no-store").json({ token: req.session.csrfToken });
}

function csrfProtection(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const expected = req.session && req.session.csrfToken;
  const actual = req.get("x-csrf-token");
  if (!expected || !actual || expected.length !== actual.length ||
      !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(actual))) {
    return res.status(403).json({ error: "Your session expired. Refresh and try again." });
  }
  next();
}

function requireAuth(req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: "Sign in to continue." });
  next();
}

function requireRole(...roles) {
  return function (req, res, next) {
    if (!req.session.user) return res.status(401).json({ error: "Sign in to continue." });
    if (req.session.mustChangePassword) return res.status(403).json({ error: "Change your temporary password before continuing." });
    if (!roles.includes(req.session.user.role)) return res.status(403).json({ error: "You do not have permission to do that." });
    next();
  };
}

function asyncRoute(handler) {
  return function (req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

module.exports = { asyncRoute, csrfProtection, csrfToken, requireAuth, requireRole };
