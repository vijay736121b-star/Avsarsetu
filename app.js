const $ = id => document.getElementById(id);
const MAX_VERIFICATION_AGE_DAYS = 7;
const ALLOWED_TYPES = new Set(["job", "scholarship", "admission"]);
let lang = "en";
let notices = [];
let loadFailed = false;

try { lang = localStorage.getItem("avsarsetu-lang") || "en"; } catch (_) {}

const words = {
  en: {
    open:"Open", closing:"Closing soon", deadline:"Deadline", noDeadline:"Deadline not announced", noticeDate:"Notice date",
    checked:"Last verified", employer:"Issuing authority", location:"Location",
    qualification:"Qualification", age:"Age rule", category:"Reservation",
    experience:"Experience", type:"Employment", pay:"Pay / stipend",
    method:"How to apply", official:"Open original notice", applyPortal:"Open application portal", corrigendum:"Open corrigendum", expired:"Closed",
    noOpen:"No currently verified open opportunities", noMatch:"No verified opportunities match these filters. Try All North Bengal or clear filters.",
    noOpenText:"We only show notices with a checked official source, a valid deadline and a recent verification. Please use the official source directory below.",
    stale:"Some notices need re-verification and are temporarily hidden.",
    loadErrorTitle:"Unable to load opportunities", loadErrorText:"Please check your internet connection and try again. No listings are shown until the data loads successfully.", retry:"Retry loading", clearFilters:"Clear filters",
    profile:"Basic profile", reviewOnly:"This is not an eligibility verdict. Check every condition in the original notice.",
    invalidAge:"Enter a whole age between 14 and 100.", profileLabel:"Preparation checklist", separator:" · ", educationLabel:"Education: ", categoryLabel:"Category: ", checklist:"Before applying, check: exact qualification and subject; age cut-off and any valid relaxation; category and certificate rules; domicile or district condition; experience and registration requirements; documents; application mode; and final date/time. Compare each point with the original notice.",
    verifiedRule:"A notice is shown only when its source and key details have been checked within the last 7 days."
  },
  hi: {
    open:"आवेदन चालू", closing:"अंतिम तारीख नजदीक", deadline:"अंतिम तारीख", noDeadline:"अंतिम तारीख घोषित नहीं", noticeDate:"नोटिस की तारीख",
    checked:"अंतिम सत्यापन", employer:"जारी करने वाला विभाग", location:"कार्यस्थल",
    qualification:"योग्यता", age:"आयु की शर्त", category:"आरक्षण",
    experience:"अनुभव", type:"नियुक्ति का प्रकार", pay:"वेतन / वजीफा",
    method:"आवेदन का तरीका", official:"मूल आधिकारिक नोटिस खोलें", applyPortal:"आवेदन पोर्टल खोलें", corrigendum:"शुद्धिपत्र खोलें", expired:"बंद",
    noOpen:"अभी कोई सत्यापित खुला अवसर उपलब्ध नहीं", noMatch:"इन फ़िल्टरों से कोई सत्यापित अवसर नहीं मिला। पूरा उत्तर बंगाल चुनें या फ़िल्टर हटाएँ।",
    noOpenText:"हम केवल वही नोटिस दिखाते हैं जिनका आधिकारिक स्रोत, सही अंतिम तारीख और हाल का सत्यापन उपलब्ध हो। नीचे दिए आधिकारिक स्रोत देखें।",
    stale:"कुछ नोटिसों का दोबारा सत्यापन जरूरी है, इसलिए उन्हें अस्थायी रूप से छिपाया गया है।",
    loadErrorTitle:"अवसरों की जानकारी लोड नहीं हो सकी", loadErrorText:"कृपया इंटरनेट कनेक्शन जाँचें और दोबारा प्रयास करें। डेटा सफलतापूर्वक लोड होने तक कोई सूची नहीं दिखाई जाएगी।", retry:"दोबारा लोड करें", clearFilters:"फ़िल्टर हटाएँ",
    profile:"बुनियादी प्रोफाइल", reviewOnly:"यह पात्रता का अंतिम निर्णय नहीं है। मूल नोटिस की हर शर्त जाँचें।",
    invalidAge:"14 से 100 के बीच पूरी आयु दर्ज करें।", profileLabel:"आवेदन से पहले की चेकलिस्ट", separator:" · ", educationLabel:"शिक्षा: ", categoryLabel:"श्रेणी: ", checklist:"आवेदन से पहले जाँचें: सही योग्यता और विषय; आयु की कट-ऑफ तारीख और लागू छूट; श्रेणी और प्रमाणपत्र; निवास/जिला शर्त; अनुभव और रजिस्ट्रेशन; जरूरी दस्तावेज; आवेदन का तरीका; अंतिम तारीख और समय। हर बिंदु मूल सरकारी नोटिस से मिलाएँ.",
    verifiedRule:"नोटिस तभी दिखेगा जब उसके स्रोत और मुख्य शर्तों का पिछले 7 दिनों में सत्यापन हुआ हो।"
  }
};

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[ch]);
}
function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0,10) === value;
}
function ageDays(dateString) {
  if (!validDate(dateString)) return Infinity;
  const today = new Date(); today.setHours(0,0,0,0);
  const checked = new Date(dateString + "T00:00:00");
  return Math.floor((today - checked) / 86400000);
}
function safeOfficialUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" ? u.href : null;
  } catch (_) { return null; }
}
function isVerifiedNotice(n) {
  if (!n || n.verified !== true || n.sourceVerified !== true || n.status !== "open") return false;
  if (!ALLOWED_TYPES.has(n.type) || !n.id || !n.title_en || !n.department || !n.district) return false;
  if (!validDate(n.noticeDate) || !validDate(n.verifiedOn)) return false;
  const hasDeadline = validDate(n.deadline);
  if (!hasDeadline && !(n.type === "scholarship" && n.deadlineStatus === "not-announced")) return false;
  if (n.noticeDate > n.verifiedOn || n.verifiedOn > new Date().toISOString().slice(0,10)) return false;
  if (ageDays(n.verifiedOn) > MAX_VERIFICATION_AGE_DAYS) return false;
  if (hasDeadline && new Date(n.deadline + "T23:59:59") < new Date()) return false;
  if (!safeOfficialUrl(n.officialUrl)) return false;
  if (typeof n.applicationMethod === "string" && /online/i.test(n.applicationMethod) && !safeOfficialUrl(n.applicationUrl)) return false;
  if (n.type === "job" && (!n.employmentType || !n.applicationMethod || !n.qualification)) return false;
  return true;
}
function dateLabel(value) {
  if (!validDate(value)) return "—";
  return new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", {
    day:"numeric", month:"short", year:"numeric"
  }).format(new Date(value + "T00:00:00"));
}
function applyLanguage() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-en]").forEach(el => {
    el.innerHTML = el.dataset[lang] || el.dataset.en || "";
  });
  $("language").textContent = lang === "en" ? "हिंदी" : "English";
  $("search").placeholder = lang === "en"
    ? "Search job, department or qualification…"
    : "नौकरी, विभाग या योग्यता खोजें…";
  render();
}
function hasActiveFilters() {
  return Boolean($("search").value.trim() || $("district").value !== "all" || $("kind").value !== "all");
}
function render() {
  const t = words[lang];
  const query = $("search").value.trim().toLowerCase();
  const district = $("district").value;
  const kind = $("kind").value;
  const today = new Date(); today.setHours(0,0,0,0);

  const staleCount = notices.filter(n =>
    n && n.verified === true && n.status === "open" &&
    validDate(n.verifiedOn) && ageDays(n.verifiedOn) > MAX_VERIFICATION_AGE_DAYS
  ).length;

  const rows = notices.filter(n => {
    if (!isVerifiedNotice(n)) return false;
    const deadline = validDate(n.deadline) ? new Date(n.deadline + "T23:59:59") : null;
    const haystack = [
      n.title_en, n.title_hi, n.department, n.district, n.qualification,
      n.employmentType, n.location, n.ageRule, n.experienceRule, n.pay,
      ...(Array.isArray(n.eligibleDistricts) ? n.eligibleDistricts : []),
      ...(Array.isArray(n.searchKeywords) ? n.searchKeywords : [])
    ].join(" ").toLowerCase();
    return (!deadline || deadline >= today) &&
      (district === "all" || n.district === district || n.district === "All North Bengal" || (Array.isArray(n.eligibleDistricts) && n.eligibleDistricts.includes(district))) &&
      (kind === "all" || n.type === kind) &&
      (!query || haystack.includes(query));
  });

  $("count").textContent = rows.length;
  $("list").innerHTML = rows.map(n => {
    const daysLeft = validDate(n.deadline) ? Math.ceil((new Date(n.deadline + "T23:59:59") - new Date()) / 86400000) : null;
    const status = daysLeft === null ? t.noDeadline : (daysLeft <= 7 ? t.closing : t.open);
    const title = lang === "hi" ? (n.title_hi || n.title_en) : n.title_en;
    const fields = [
      [t.employer, n.department], [t.location, n.location || n.district], [lang === "hi" ? "पदों की संख्या" : "Vacancies", n.vacancies],
      [t.qualification, n.qualification], [t.age, n.ageRule],
      [t.category, n.reservationRule], [t.experience, n.experienceRule],
      [t.type, n.employmentType], [t.pay, n.pay],
      [t.method, n.applicationMethod]
    ].filter(pair => pair[1]);
    return `<article class="card">
      <div class="notice-top"><span class="notice-status ${daysLeft !== null && daysLeft <= 7 ? "soon" : ""}">${safe(status)}</span><small>${safe(n.district)} · ${safe(n.type)}</small></div>
      <h3>${safe(title)}</h3>
      <div class="notice-details">${fields.map(([label,value]) => `<p><b>${safe(label)}:</b> ${safe(value)}</p>`).join("")}</div>
      <div class="notice-dates">
        <span><b>${safe(t.noticeDate)}:</b> ${safe(dateLabel(n.noticeDate))}</span>
        <span><b>${safe(t.checked)}:</b> ${safe(dateLabel(n.verifiedOn))}</span>
        <span class="deadline"><b>${safe(t.deadline)}:</b> ${safe(validDate(n.deadline) ? dateLabel(n.deadline) : t.noDeadline)}</span>
      </div>
      <a class="official-link" href="${safe(safeOfficialUrl(n.officialUrl))}" target="_blank" rel="noopener noreferrer">${safe(t.official)} ↗</a>
      ${safeOfficialUrl(n.applicationUrl) ? `<a class="official-link" href="${safe(safeOfficialUrl(n.applicationUrl))}" target="_blank" rel="noopener noreferrer">${safe(t.applyPortal)} ↗</a>` : ""}
      ${safeOfficialUrl(n.corrigendumUrl) ? `<a class="official-link" href="${safe(safeOfficialUrl(n.corrigendumUrl))}" target="_blank" rel="noopener noreferrer">${safe(t.corrigendum)} ↗</a>` : ""}
    </article>`;
  }).join("");

  $("empty").hidden = rows.length > 0;
  if (!rows.length) {
    const hasFilters = Boolean(query || district !== "all" || kind !== "all");
    $("empty").querySelector("h3").textContent = loadFailed ? t.loadErrorTitle : (hasFilters ? t.noMatch : t.noOpen);
    $("empty").querySelector("p").textContent = loadFailed ? t.loadErrorText : (staleCount ? t.stale : (hasFilters ? t.noMatch : t.noOpenText));
  }
  $("retry").hidden = !loadFailed;
  $("retry").textContent = t.retry;
  $("clearFilters").hidden = loadFailed || !hasActiveFilters();
  $("clearFilters").textContent = t.clearFilters;
  const rule = document.getElementById("verificationRule");
  if (rule) rule.textContent = t.verifiedRule;
}
["search","district","kind"].forEach(id =>
  $(id).addEventListener(id === "search" ? "input" : "change", render)
);
$("language").addEventListener("click", () => {
  lang = lang === "en" ? "hi" : "en";
  try { localStorage.setItem("avsarsetu-lang", lang); } catch (_) {}
  applyLanguage();
});
$("year").textContent = new Date().getFullYear();
function populateNoticeChoices() {
  const select = $("noticeChoice");
  if (!select) return;
  const previous = select.value;
  const current = notices.filter(isVerifiedNotice).sort((a,b) => (a.deadline || "9999").localeCompare(b.deadline || "9999"));
  select.innerHTML = '<option value="">Select a currently listed notice / वर्तमान नोटिस चुनें</option>' +
    current.map(n => '<option value="' + safe(n.id) + '">' + safe((lang === "hi" ? (n.title_hi || n.title_en) : n.title_en) + " — " + n.district) + '</option>').join("");
  if (current.some(n => n.id === previous)) select.value = previous;
}
$("checker").addEventListener("click", () => {
  populateNoticeChoices();
  $("modal").showModal();
});
$("review").addEventListener("click", () => {
  const age = Number($("age").value);
  const t = words[lang];
  const selected = notices.find(n => n.id === $("noticeChoice").value && isVerifiedNotice(n));
  if (!Number.isInteger(age) || age < 14 || age > 100) {
    $("answer").textContent = t.invalidAge;
    return;
  }
  if (!selected) {
    $("answer").textContent = lang === "hi" ? "कृपया सूची से एक वर्तमान सत्यापित नोटिस चुनें।" : "Please select a currently verified notice from the list.";
    return;
  }
  const profile = $("category").value + " · " + $("education").value + " · " + age + (lang === "hi" ? " वर्ष" : " years");
  const title = lang === "hi" ? (selected.title_hi || selected.title_en) : selected.title_en;
  const result = lang === "hi"
    ? "चुना गया नोटिस: " + title + " (" + selected.district + ")। आपकी प्रोफाइल: " + profile + "।\n\nनोटिस में दी गई योग्यता: " + selected.qualification + "\nआयु की शर्त: " + selected.ageRule + "\nश्रेणी/आरक्षण: " + selected.reservationRule + "\nअनुभव: " + selected.experienceRule + "\n\nप्रारंभिक समीक्षा: यह टूल आपकी जानकारी को नोटिस की शर्तों से भरोसेमंद तरीके से मिलाकर पात्रता तय नहीं कर सकता। कृपया मूल नोटिस में आयु की कट-ऑफ तारीख, विषय/डिग्री, प्रमाणपत्र, निवास, अनुभव, दस्तावेज और आवेदन का तरीका स्वयं मिलाएँ। अंतिम निर्णय संबंधित विभाग का है।"
    : "Selected notice: " + title + " (" + selected.district + "). Your profile: " + profile + ".\n\nQualification stated: " + selected.qualification + "\nAge rule: " + selected.ageRule + "\nCategory/reservation: " + selected.reservationRule + "\nExperience: " + selected.experienceRule + "\n\nPreliminary review: this tool cannot reliably determine eligibility from these profile fields. Manually compare the age cut-off date, subject/degree, certificates, domicile, experience, documents and application method in the original notice. The recruiting authority makes the final decision.";
  $("answer").textContent = result;
});
async function loadNotices() {
  loadFailed = false;
  $("retry").hidden = true;
  try {
    const response = await fetch("data/opportunities.json", { cache:"no-store" });
    if (!response.ok) throw new Error("Could not load notices");
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error("Notice data must be an array");
    notices = data;
  } catch (_) {
    loadFailed = true;
    notices = [];
  }
  render();
}
$("retry").addEventListener("click", loadNotices);
$("clearFilters").addEventListener("click", () => {
  $("search").value = "";
  $("district").value = "all";
  $("kind").value = "all";
  render();
});
loadNotices();

applyLanguage();
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
