# Project progress

- Current version: 0.1.0
- Maturity level: 1 (prototype)
- Last updated: 2026-12-29
- Last completed milestone: frontend on sample data, awaiting owner review

## Completed

- Homepage, search with filters, vehicle, brand and seller pages
- Buy/Rent popup ending in a WhatsApp chat
- Sign-in popup that continues the intended action
- Customer profile: history, enquiries, recommendations, favorites, settings
- Brand, dealership and rental agency dashboard with approval status
- Admin dashboard: approvals, users, brands and cars, database, enquiries, log
- Sign-up by account type, with admin approval for businesses
- Sellers' own photos, descriptions and cars missing from the list
- Car reviews with a bought-or-rented label and a window showing them all
- Sorting by price and by most saved; saving companies as well as cars
- Rental agencies in search; readable headings and labels; recovery from slow, failed and expired requests
- Reviews, notifications, and loading, empty and error states

## Remaining

- Real seller details; photos later
- The open questions in [APP.md](APP.md)

## Verification results

- Passed: type check, production build, 26 automated tests
- Passed: browser run in Chromium of the buy/rent, review, sign-up, listing, approval and admin flows
- Passed: no sideways scrolling at 375 px wide on 13 pages
- Passed: automated accessibility scan (axe) on 13 pages
- Passed: slow connection, failed request, retry and expired sign-in, with simulated faults
- Not run: Safari, Firefox, physical phones, screen readers
- Not run: opening a real WhatsApp chat (sample numbers are fictional)

## Blockers

None for the frontend.

## Next steps

1. Owner reviews the frontend and answers the open questions.
2. Merge to `main` once approved.
3. The backend developer starts from "For the backend developer" in [APP.md](APP.md).
