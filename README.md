# AvsarSetu – अवसर सेतु

A lightweight Hindi + English, mobile-first PWA for verified public opportunities in North Bengal.

## Features
- Responsive mobile-first interface and Hindi/English toggle
- Eight North Bengal district filters, search and opportunity categories
- Official district, state and employment source directory
- Basic eligibility information helper (not an official eligibility decision)
- PWA manifest and service worker
- Privacy and verification guidelines
- Empty opportunity dataset by design: no invented vacancies

## Publish with GitHub Pages
1. Open repository **Settings → Pages**.
2. Select **Deploy from a branch**.
3. Choose branch `main` and folder `/(root)`, then Save.
4. Wait for deployment. Site URL: https://vijay736121b-star.github.io/Avsarsetu/

## Add a verified notice
Add an object to `data/opportunities.json`:
```json
{
  "id":"unique-id",
  "type":"job",
  "title_en":"Post title",
  "title_hi":"पद का नाम",
  "department":"Issuing authority",
  "district":"Alipurduar",
  "qualification":"Exact qualification from the notice",
  "deadline":"2027-01-31",
  "noticeDate":"2027-01-10",
  "verifiedOn":"2027-01-12",
  "status":"open",
  "verified":true,
  "officialUrl":"https://official-government-domain.example/notice.pdf"
}
```
Allowed types: `job`, `scholarship`, `admission`.

## Mandatory verification
- Confirm the original notice is hosted on an official government/institution domain.
- Confirm applications are open and the deadline has not passed.
- Verify exact age cut-off, category relaxation, education, percentage, subject/trade, experience, domicile, language and physical standards.
- Distinguish permanent, contractual, temporary, outsourced and walk-in roles.
- Never assume unrelated experience or a diploma meets a post's requirement.
- Record notice date and verification date. Remove expired/withdrawn notices.
- If any key condition is unclear, state the uncertainty; do not mark the candidate eligible.

## Limitations
- This version does not automatically crawl government websites.
- Eligibility helper is informational only and does not apply post-specific reservation rules.
- No live vacancy data is preloaded to avoid misinformation.
- Offline cache may show older opportunity data until refreshed online.
