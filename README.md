# AvsarSetu – अवसर सेतु

A lightweight Hindi + English, mobile-first public-opportunity information PWA for North Bengal.

## Features
- Responsive mobile-first interface and Hindi/English toggle
- Eight North Bengal district filters, search and opportunity categories
- Official district, state and employment source directory
- Basic profile review (not an eligibility decision)
- PWA manifest and service worker
- Conservative vacancy display rules: no invented listings, expired listings or stale verification
- Each job card can show employer, location, qualification, age, reservation, experience, employment type, pay, application method, notice date, verification date and deadline

## Publish
GitHub Pages is configured from branch `main`, folder `/(root)`.
Site: https://vijay736121b-star.github.io/Avsarsetu/

## Adding a notice
Only add a notice after manually reading the original official notification and confirming the application portal is open. Example:

```json
{
  "id": "unique-notice-id",
  "type": "job",
  "title_en": "Post title",
  "title_hi": "पद का नाम",
  "department": "Issuing authority",
  "district": "Alipurduar",
  "location": "Work location stated in notice",
  "qualification": "Exact qualification wording from notice",
  "ageRule": "Exact age and cut-off date; otherwise say not specified",
  "reservationRule": "Exact category-wise relaxation; otherwise say not specified",
  "experienceRule": "Exact experience requirement; do not infer equivalence",
  "employmentType": "Permanent / Contractual / Temporary / Outsourced / Walk-in",
  "pay": "Exact pay or stipend stated in notice",
  "applicationMethod": "Online portal / Offline submission / Walk-in",
  "noticeDate": "2026-12-20",
  "verifiedOn": "2026-12-27",
  "deadline": "2027-01-10",
  "status": "open",
  "verified": true,
  "sourceVerified": true,
  "officialUrl": "https://official-authority.example/notice.pdf",
  "applicationUrl": "https://official-authority.example/apply"
}
```

Allowed `type`: `job`, `scholarship`, `admission`.

## Mandatory checks before setting verified=true
1. Original notice is published by the recruiting government department, district administration, court, institution or an officially authorized agency.
2. The original notice URL and the application portal URL are checked separately. For online applications, add the exact working portal as `applicationUrl`; never use a search-result page or an unofficial intermediary.
3. Notice date, application start, closing date and age cut-off are read from the notice.
4. SC/ST/OBC/EWS/PwBD relaxation is copied only when explicitly supported by the notice and applicable rules.
5. Education, minimum percentage, subject/trade, computer certificate wording and experience are checked separately.
6. Domicile, local preference, language, gender and physical standards are checked where applicable.
7. Employment type, pay, work location and application method are recorded.
8. Unknown or unstated conditions must be written as "Not specified in notice" in the card data; never guess.
9. `sourceVerified: true` means a human has checked the issuing authority and original source. It is not inferred from a search result.
10. For online applications, `applicationUrl` is mandatory and must use HTTPS. Offline and walk-in notices may omit it when the notice clearly explains the method.
11. Recheck the original notice at least every 7 days. The app automatically hides notices whose verification is older than 7 days, whose deadline has passed, whose dates are malformed, or whose source is not HTTPS.
12. Set status to `closed` or remove the listing when the notice closes, is withdrawn or is corrected.



## Automated data validation
- Run `node scripts/validate-opportunities.js` before publishing opportunity-data changes.
- GitHub Actions runs the same validation on pushes and pull requests that change the opportunity data, validator or workflow.
- The validator checks JSON structure, unique IDs, allowed opportunity types and districts, required bilingual fields, verification flags, dates, HTTPS source links, and online application URLs.
- A successful automated check validates data structure and consistency only. It does not independently prove that a notice is genuine, still open, or that an applicant is eligible; a person must still read the original official notice and check the application portal.

## Important limitations
- This is not an official government service and does not recruit.
- The app does not automatically crawl government websites or send alerts.
- A 7-day verification freshness rule is a safety filter, not a guarantee that a vacancy remains open; recheck the official portal immediately before applying.
- The profile helper is not a post-specific eligibility calculation and does not apply reservation rules.
- No vacancies are preloaded until they are individually verified.
