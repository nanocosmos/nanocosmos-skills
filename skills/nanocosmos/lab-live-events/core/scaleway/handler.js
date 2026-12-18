// Scaleway Serverless Functions entry point (runtime node22, handler "handler.handle").
// It wraps the live event site (written for Cloudflare Workers) without changing how it works:
// Scaleway event -> web Request -> site.fetch(request, env) -> web Response -> Scaleway result.
//
// Environment (set on the function in the Scaleway console):
//   DATABASE_URL  secret  postgres://<IAM principal id>:<IAM secret key>@<db host>:5432/<db name>?sslmode=require
//   HOST_KEY      secret  password for the host controls on /studio
const { D1Postgres } = require("./d1-pg.js");
const site = require("./site.mjs").default;

let env = null;
function getEnv() {
  if (!env) {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set on the function");
    env = { DB: new D1Postgres(process.env.DATABASE_URL), HOST_KEY: process.env.HOST_KEY || "" };
  }
  return env;
}

function header(headers, name) {
  if (!headers) return undefined;
  const k = Object.keys(headers).find((h) => h.toLowerCase() === name);
  return k ? headers[k] : undefined;
}

async function handle(event, context) {
  const method = (event.httpMethod || "GET").toUpperCase();
  const host = header(event.headers, "x-forwarded-host") || header(event.headers, "host") || "localhost";
  const qs = new URLSearchParams(event.queryStringParameters || {}).toString();
  const url = "https://" + host + (event.path || "/") + (qs ? "?" + qs : "");

  const headers = new Headers();
  for (const [k, v] of Object.entries(event.headers || {})) if (v != null) headers.set(k, String(v));
  let body;
  if (event.body && method !== "GET" && method !== "HEAD") {
    body = event.isBase64Encoded ? Buffer.from(event.body, "base64") : event.body;
  }

  let res;
  try {
    const ctx = { waitUntil: (p) => Promise.resolve(p).catch(() => {}), passThroughOnException() {} };
    res = await site.fetch(new Request(url, { method, headers, body }), getEnv(), ctx);
  } catch (e) {
    return { statusCode: 500, headers: { "content-type": "text/plain" }, body: "Server error: " + (e && e.message) };
  }

  const out = {};
  res.headers.forEach((v, k) => { out[k] = v; });
  return { statusCode: res.status, headers: out, body: await res.text() };
}

module.exports = { handle };
