import fs from "node:fs";

const file = "data/opportunities.json";
const notices = JSON.parse(fs.readFileSync(file, "utf8"));
if (!Array.isArray(notices)) throw new Error("Opportunity data must be a JSON array.");

const allowedTypes = new Set(["job", "scholarship", "admission"]);
const required = [
  "id", "type", "title_en", "department", "district", "location",
  "qualification", "ageRule", "reservationRule", "experienceRule",
  "employmentType", "pay", "applicationMethod",
  "noticeDate", "verifiedOn", "deadline", "status",
  "verified", "sourceVerified", "officialUrl"
];
const isDate = value => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};
const today = new Date().toISOString().slice(0, 10);
const now = Date.now();

for (const [index, notice] of notices.entries()) {
  const label = `Notice #${index + 1}`;
  if (!notice || typeof notice !== "object" || Array.isArray(notice)) {
    throw new Error(`${label} must be an object.`);
  }
  for (const key of required) {
    if (notice[key] === undefined || notice[key] === null || notice[key] === "") {
      throw new Error(`${label} is missing required field: ${key}`);
    }
  }
  if (!allowedTypes.has(notice.type)) throw new Error(`${label}: invalid type.`);
  if (notice.verified !== true || notice.sourceVerified !== true) {
    throw new Error(`${label}: both verified and sourceVerified must be true after human review.`);
  }
  if (notice.status !== "open") throw new Error(`${label}: only open notices may be listed.`);
  for (const key of ["noticeDate", "verifiedOn", "deadline"]) {
    if (!isDate(notice[key])) throw new Error(`${label}: invalid ${key} date.`);
  }
  if (notice.noticeDate > notice.verifiedOn || notice.verifiedOn > today) {
    throw new Error(`${label}: notice/verification dates are inconsistent.`);
  }
  if (notice.deadline < today) throw new Error(`${label}: deadline has passed; remove or close this notice.`);
  const verifiedAt = new Date(notice.verifiedOn + "T00:00:00Z").getTime();
  if (now - verifiedAt > 7 * 86400000) {
    throw new Error(`${label}: verification is older than 7 days; re-check the official source.`);
  }
  let url;
  try { url = new URL(notice.officialUrl); } catch { throw new Error(`${label}: officialUrl is invalid.`); }
  if (url.protocol !== "https:") throw new Error(`${label}: officialUrl must use HTTPS.`);
  if (notice.type === "job") {
    for (const key of ["ageRule", "reservationRule", "qualification", "experienceRule",
      "employmentType", "pay", "applicationMethod", "location"]) {
      if (typeof notice[key] !== "string" || !notice[key].trim()) {
        throw new Error(`${label}: job field ${key} must be stated or explicitly marked "Not specified in notice".`);
      }
    }
  }
}
console.log(`Validated ${notices.length} opportunity notice(s). No expired, stale or unverified entry found.`);
