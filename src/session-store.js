"use strict";

const session = require("express-session");
const pool = require("./db");

class MySQLSessionStore extends session.Store {
  get(id, callback) {
    pool.execute("SELECT data FROM sessions WHERE session_id = ? AND expires_at > ?", [id, Date.now()])
      .then(function ([rows]) {
        callback(null, rows.length ? JSON.parse(rows[0].data) : null);
      })
      .catch(callback);
  }

  set(id, value, callback) {
    const expiresAt = value.cookie && value.cookie.expires ? new Date(value.cookie.expires).getTime() : Date.now() + 8 * 60 * 60 * 1000;
    pool.execute(
      "INSERT INTO sessions (session_id, expires_at, data) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE expires_at = VALUES(expires_at), data = VALUES(data)",
      [id, expiresAt, JSON.stringify(value)]
    ).then(function () { if (callback) callback(null); }).catch(function (error) { if (callback) callback(error); });
  }

  destroy(id, callback) {
    pool.execute("DELETE FROM sessions WHERE session_id = ?", [id])
      .then(function () { if (callback) callback(null); })
      .catch(function (error) { if (callback) callback(error); });
  }

  touch(id, value, callback) {
    const expiresAt = value.cookie && value.cookie.expires ? new Date(value.cookie.expires).getTime() : Date.now() + 8 * 60 * 60 * 1000;
    pool.execute("UPDATE sessions SET expires_at = ? WHERE session_id = ?", [expiresAt, id])
      .then(function () { if (callback) callback(null); })
      .catch(function (error) { if (callback) callback(error); });
  }
}

module.exports = MySQLSessionStore;
