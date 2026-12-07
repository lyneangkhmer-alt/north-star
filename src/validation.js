"use strict";

function text(value, maxLength) {
  const result = String(value == null ? "" : value).trim();
  return result.length <= maxLength ? result : "";
}

function email(value) {
  const result = text(value, 190).toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result) ? result : "";
}

function id(value) {
  const result = Number(value);
  return Number.isSafeInteger(result) && result > 0 ? result : 0;
}

function amount(value) {
  const result = Number(value);
  return Number.isFinite(result) && result > 0 && result <= 1000000000 ? Math.round(result * 100) / 100 : 0;
}

function date(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
  const parsed = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value ? value : "";
}

function month(value) {
  return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) ? value + "-01" : "";
}

function temporaryPassword() {
  return require("node:crypto").randomBytes(18).toString("base64url");
}

module.exports = { amount, date, email, id, month, temporaryPassword, text };
