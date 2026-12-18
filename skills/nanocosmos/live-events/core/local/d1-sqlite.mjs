// A stand-in for Cloudflare D1 on top of Node's built-in SQLite (node:sqlite, Node 22.13 or newer).
// The site code calls env.DB.prepare(sql).bind(...).first() / .all() / .run() and env.DB.batch([...])
// as it does on Cloudflare. D1 is SQLite too, so the SQL runs unchanged.
import { DatabaseSync } from "node:sqlite";

class Statement {
  constructor(db, sql, params = []) { this.db = db; this.sql = sql; this.params = params; }
  bind(...params) { return new Statement(this.db, this.sql, params); }
  _stmt() { return this.db.sqlite.prepare(this.sql); }
  _exec() {
    const st = this._stmt();
    return /^\s*(SELECT|WITH)/i.test(this.sql) ? { rows: st.all(...this.params) } : { info: st.run(...this.params), rows: [] };
  }
  async first(col) { const row = this._stmt().get(...this.params) || null; return row && col ? row[col] : row; }
  async all() { return { results: this._stmt().all(...this.params), success: true }; }
  async run() { const i = this._stmt().run(...this.params); return { success: true, meta: { changes: Number(i.changes) } }; }
}

export class D1Sqlite {
  constructor(file) {
    this.sqlite = new DatabaseSync(file);
    this.sqlite.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 3000;");
  }
  prepare(sql) { return new Statement(this, sql); }
  async batch(stmts) {
    this.sqlite.exec("BEGIN");
    try {
      const out = stmts.map((s) => { const r = s._exec(); return { results: r.rows, success: true }; });
      this.sqlite.exec("COMMIT");
      return out;
    } catch (e) { this.sqlite.exec("ROLLBACK"); throw e; }
  }
}
