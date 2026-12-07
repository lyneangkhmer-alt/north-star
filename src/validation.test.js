"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { amount, date, email, id, month, text } = require("./validation");

test("validates and normalizes school account email", function () {
  assert.equal(email("  ADMIN@Example.edu "), "admin@example.edu");
  assert.equal(email("not-an-email"), "");
  assert.equal(email("a".repeat(191) + "@example.edu"), "");
});

test("accepts only positive safe identifiers", function () {
  assert.equal(id("42"), 42);
  assert.equal(id("0"), 0);
  assert.equal(id("4.2"), 0);
  assert.equal(id("9007199254740992"), 0);
});

test("validates finite positive money and rounds to cents", function () {
  assert.equal(amount("12.345"), 12.35);
  assert.equal(amount(0), 0);
  assert.equal(amount(-4), 0);
  assert.equal(amount(Infinity), 0);
});

test("rejects impossible dates and validates month input", function () {
  assert.equal(date("2024-02-29"), "2024-02-29");
  assert.equal(date("2025-02-29"), "");
  assert.equal(date("2026-13-01"), "");
  assert.equal(month("2026-12"), "2026-12-01");
  assert.equal(month("2026-00"), "");
});

test("bounds user-provided text without coercing null", function () {
  assert.equal(text("  Student  ", 20), "Student");
  assert.equal(text("x".repeat(5), 4), "");
  assert.equal(text(null, 5), "");
});
