# SafarGo

- Version: 0.1.0
- Maturity level: 1 (prototype)
- Last updated: 2026-12-29
- Platform: web, for desktop, tablet and mobile
- Stack: React, TypeScript, Vite, React Router, plain CSS, Vitest

## Purpose

Let people browse and compare offers on cars to buy or rent, and put them in
touch with the seller. SafarGo is not a ride-hailing service and takes no payments.

## Roles

| Role | Can do |
| --- | --- |
| Guest | Browse, search, and view vehicles, brands and sellers |
| Customer | Also contact sellers about a vehicle, save favorites, see history |
| Brand | Submit its own vehicles and brand details for approval |
| Dealership | Submit its own sale listings and details for approval |
| Rental agency | Submit its own rental listings and details for approval |
| Admin | Approve submissions; manage users, brands and cars; see enquiries and the action log |

Anyone can sign up as a customer, dealership, rental agency or brand. A business
stays hidden until an admin approves it. Admin accounts are only made by an admin.

The interface only shows or hides things. A backend must enforce every rule.

## Main workflows

1. **Buy or rent:** find a vehicle, choose Buy or Rent, sign in if needed, choose a seller (and dates for a rental), then continue on WhatsApp with a prepared message.
2. **Join as a business:** sign up with the business details, wait for an admin's approval, and correct and resend them if rejected.
3. **List a vehicle:** a business submits a new or changed record, an admin approves or rejects it, and only approved changes go public.
4. **Run the platform:** an admin manages users, brands, cars and the featured brand. Each action is logged.

## Features

| Feature | Status |
| --- | --- |
| Homepage, search, filters, vehicle, brand and seller pages | Done on sample data |
| WhatsApp enquiries and "My enquiries" | Done on sample data |
| Profile, history, favorites, recommendations | Done on sample data |
| Business sign-up with admin approval | Done on sample data |
| Sellers' own photos, descriptions and cars missing from the list | Done on sample data |
| Business and admin dashboards | Done on sample data |
| Car reviews | Done on sample data |
| Business reviews and in-app notifications | Display done; rules open, see below |
| Payments | Removed at the owner's request |

## Data model

Defined in `frontend/src/api/types.ts`.

- **Brand** has many **Vehicles** (a model with its specifications and photos).
- **Seller** is a dealership or a rental agency. An **Offer** is one seller's price, condition, mileage, quantity, photos and description for one vehicle, to buy or to rent.
- **Enquiry** records that a customer opened a WhatsApp chat about an offer.
- **VehicleReview** is one customer's rating and text for a vehicle, with their own statement on whether they bought or rented it. One per customer and vehicle; it can be edited.
- **Submission** is a business's proposed change, awaiting an admin.
- A `registration` submission is a new business account. The **Seller** or **Brand** record is created only when it is approved.
- **User** has one role; business users are linked to one brand or seller.

## Architecture

`frontend/src`:

- `api/types.ts`: the data types and the `Api` interface, which is everything the interface needs from a backend
- `api/index.ts`: the one place that chooses the `Api` implementation
- `api/mock/`: sample data and an in-browser implementation of `Api`
- `components/`, `pages/`: interface
- `state/session.tsx`: signed-in user, sign-in popup, favorites, unread count
- `lib/`: dates, formatting, WhatsApp links, image reading, request state

## For the backend developer

The backend is built separately. The interface calls only the `Api` interface in
`api/types.ts`. Write an implementation that calls the server, use it in
`api/index.ts` in place of `createMockApi()`, and set `usingSampleData` to
`false` there, which also removes the sample banner and accounts.

- `api/mock/mockApi.ts` shows the expected behaviour of every call, and its tests describe the rules.
- Failures must be thrown as `ApiError`. The code decides what the user sees: `unauthenticated` asks them to sign in again and keeps what they typed; `network` offers a retry.
- The server must enforce roles, ownership, approval and who can review. The interface does not provide security.
- The server must refuse `admin` at sign-up, hide businesses until approved, and refuse listings from them until then.
- An offer submission may carry `newVehicle`, a car (and possibly brand) missing from the catalogue. On approval, reuse a matching entry rather than adding a duplicate.
- Approving a brand sign-up whose brand already exists hands that page to the account, unless another account manages it.
- Sorting by price, favorites and popularity happens on the server.
- Prices, quantities, popularity, search order, distances, `datesPassed` and `canReview` come from the server.
- Images are plain URLs when read. When submitted they are currently data URLs, at most 1000 px on the longest side; agree an upload method.
- Lists are returned whole. Agree on paging before there are many vehicles.

## Decisions

| Date | Decision | Reason |
| --- | --- | --- |
| 2026-12-28 | No payment feature. Buy/Rent ends in "Chat on WhatsApp" | Requested by the project owner |
| 2026-12-28 | The cart, transaction statuses and "Failed Rent" become "My enquiries". A rental whose start date has gone by stays visible, marked "Dates have passed" | SafarGo cannot know what was agreed in a private chat |
| 2026-12-28 | Sign-in is still required before contacting a seller about a vehicle | Frontend specification, sections 8.4 and 17 |
| 2026-12-28 | Subtitles use a dark yellow (`#946200`); orange buttons have black text | Bright yellow, or white on orange, is too faint to read |
| 2026-12-29 | Headings use `#F06000`; the logo and buttons keep `#FF6600` | `#FF6600` on white is just under the contrast minimum for large text |
| 2026-12-29 | The Dealerships search category also lists rental agencies, labelled as such | The specification asks for both to be findable but names three categories |
| 2026-12-29 | Ascending means price, low to high. It is on brand pages and in the search filters | Owner placed it with filtering; price is the assumed field |
| 2026-12-29 | Customers can save cars, brands, dealerships and rental agencies. The favorites sort puts the cars saved by most customers first | Owner's definition of favorites |
| 2026-12-29 | Sellers add their own photos and description to a listing, and can list a car that is not in the catalogue | Approved by the project owner |
| 2026-12-29 | Sign-up asks for the account type. Businesses need an admin's approval before they are public | Approved by the project owner; stops people posing as a business |
| 2026-12-29 | Any customer can review a car and must state whether they bought or rented it. The statement is shown as a label and is not verified | Requested by the project owner; SafarGo does not see the deals |
| 2026-12-29 | No side-by-side comparison page | Requested by the project owner |
| 2026-12-29 | Car illustrations stay for now | Owner does not need real photos yet |
| 2026-12-29 | The backend is built by someone else; this work covers the frontend only | Requested by the project owner |
| 2026-12-28 | Filters are a dropdown on the homepage and a side panel on wide results pages | Combines the specification with the reference design |

## Open questions

- Dealership and agency reviews: who may write them, now that no completed transaction is recorded? That form appears only when the API says `canReview`.
- Business checks: what proof should an admin ask for before approving a brand or dealer?
- Review moderation, and the rating scale: 1 to 5 is assumed.
- Rental return date: currently start date plus number of days (`returnDate` in `lib/dates.ts`).
- Recommendations: exact logic. The sample lists matches for the customer's recent searches.
- Notifications: delivery beyond the in-app list.
- Currency, country and languages.

## Known limitations

- No backend: data is sample data and sign-in is simulated.
- Vehicle pictures are illustrations until real photos are supplied.
- `Logo/SafarGo_stacked.png` is cut off on the right, so it is not used.

## Backlog

- Owner decisions on the open questions above
- Seller details and a complete stacked logo
- Checks in Safari and Firefox, on real phones and with a screen reader
