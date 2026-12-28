#!/usr/bin/env node
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const file = path.join(__dirname, "..", "data", "opportunities.json");
const types = new Set(["job", "scholarship", "admission"]);
const districts = new Set(["Alipurduar","Jalpaiguri","Cooch Behar","Darjeeling","Kalimpong","Uttar Dinajpur","Dakshin Dinajpur","Malda","All North Bengal"]);
const errors = [];
const check = (ok, message) => { if (!ok) errors.push(message); };
const dateOK = value => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0,10) === value;
};
const https = value => { try { return new URL(value).protocol === "https:"; } catch { return false; } };
let rows;
try { rows = JSON.parse(fs.readFileSync(file, "utf8")); }
catch (e) { console.error("Invalid opportunities JSON:", e.message); process.exit(1); }
check(Array.isArray(rows), "Root value must be an array.");
if (!Array.isArray(rows)) process.exit(1);
const ids = new Set();
rows.forEach((n, i) => {
  const label = "Record #" + (i + 1) + " (" + (n && n.id || "no id") + ")";
  check(n && typeof n === "object" && !Array.isArray(n), label + ": must be an object.");
  if (!n || typeof n !== "object" || Array.isArray(n)) return;
  check(typeof n.id === "string" && n.id.trim(), label + ": missing id.");
  if (n.id) { check(!ids.has(n.id), label + ": duplicate id."); ids.add(n.id); }
  check(types.has(n.type), label + ": unsupported type.");
  ["title_en","title_hi","department","district","qualification"].forEach(k =>
    check(typeof n[k] === "string" && n[k].trim(), label + ": missing " + k + "."));
  check(districts.has(n.district), label + ": unknown district.");
  check(n.verified === true && n.sourceVerified === true && n.status === "open", label + ": record must be verified and open.");
  check(dateOK(n.noticeDate), label + ": invalid noticeDate.");
  check(dateOK(n.verifiedOn), label + ": invalid verifiedOn.");
  if (dateOK(n.noticeDate) && dateOK(n.verifiedOn)) check(n.noticeDate <= n.verifiedOn, label + ": noticeDate is after verifiedOn.");
  check(https(n.officialUrl), label + ": officialUrl must be HTTPS.");
  if (n.deadline == null) check(n.type === "scholarship" && n.deadlineStatus === "not-announced", label + ": missing deadline is only allowed for scholarships marked not-announced.");
  else check(dateOK(n.deadline), label + ": invalid deadline.");
  if (n.type === "job" || n.type === "admission") check(typeof n.applicationMethod === "string" && n.applicationMethod.trim(), label + ": missing applicationMethod.");
  if (typeof n.applicationMethod === "string" && /online/i.test(n.applicationMethod)) check(https(n.applicationUrl), label + ": online application needs an HTTPS applicationUrl.");
  if (n.applicationUrl != null) check(https(n.applicationUrl), label + ": applicationUrl must be HTTPS.");
  if (Array.isArray(n.eligibleDistricts)) n.eligibleDistricts.forEach(d => check(districts.has(d) && d !== "All North Bengal", label + ": unknown eligible district " + d + "."));
});
if (errors.length) { console.error("Validation failed (" + errors.length + "):"); errors.forEach(e => console.error(" - " + e)); process.exit(1); }
console.log("Opportunity validation passed: " + rows.length + " records; " + ids.size + " unique IDs.");
