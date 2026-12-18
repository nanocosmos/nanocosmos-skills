// A small stand-in for Cloudflare D1 on top of PostgreSQL (Scaleway Serverless SQL Database).
// The site code calls env.DB.prepare(sql).bind(...).first() / .all() / .run() and env.DB.batch([...]),
// exactly as on Cloudflare; this file turns those calls into PostgreSQL queries.
const { Pool, types } = require("pg");

// COUNT(*) and BIGINT come back as text by default; the site expects numbers.
types.setTypeParser(20, (v) => (v === null ? null : Number(v)));

// SQLite "?" placeholders -> PostgreSQL "$1, $2, ..." (no "?" appears inside string literals here).
// INTEGER -> BIGINT in CREATE TABLE, because the site stores millisecond timestamps.
function toPg(sql) {
  let n = 0;
  let out = sql.replace(/\?/g, () => "$" + ++n);
  if (/^\s*CREATE TABLE/i.test(out)) out = out.replace(/\bINTEGER\b/g, "BIGINT");
  // In PostgreSQL an upsert must name the table for its own columns ("rooms.rev", not "rev").
  const up = out.match(/^\s*INSERT INTO (\w+)[\s\S]*ON CONFLICT/i);
  if (up) out = out.replace(/(DO UPDATE SET[\s\S]*)/i, (m) => m.replace(/= (\w+) \+ 1/g, "= " + up[1] + ".$1 + 1"));
  return out;
}

class Statement {
  constructor(db, sql, params = []) { this.db = db; this.sql = sql; this.params = params; }
  bind(...params) { return new Statement(this.db, this.sql, params); }
  async _q(client) { return (client || this.db.pool).query(toPg(this.sql), this.params); }
  async first(col) {
    const r = await this._q();
    const row = r.rows[0] || null;
    return row && col ? row[col] : row;
  }
  async all() { const r = await this._q(); return { results: r.rows, success: true }; }
  async run() { const r = await this._q(); return { success: true, meta: { changes: r.rowCount } }; }
}

class D1Postgres {
  constructor(connectionString) {
    this.pool = new Pool({
      connectionString,
      ssl: /sslmode=disable/.test(connectionString) ? false : { rejectUnauthorized: true },
      max: 3,
      idleTimeoutMillis: 10000
    });
    this.pool.on("error", () => {}); // a dropped idle connection must not crash the function
  }
  prepare(sql) { return new Statement(this, sql); }
  async batch(stmts) {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const out = [];
      for (const s of stmts) { const r = await s._q(client); out.push({ results: r.rows, success: true }); }
      await client.query("COMMIT");
      return out;
    } catch (e) {
      try { await client.query("ROLLBACK"); } catch (_) {}
      throw e;
    } finally {
      client.release();
    }
  }
}

module.exports = { D1Postgres, toPg };
