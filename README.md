# SafarGo

A car marketplace that connects customers with brands, dealerships and rental
agencies. Customers find a vehicle on SafarGo, then agree price, payment and
handover with the seller on WhatsApp.

This repository holds the frontend. It runs on sample data in the browser; the
backend is built separately (see "For the backend developer" in docs/APP.md).

## Run it

Requires Node.js 22 or newer.

```sh
cd frontend
npm install
npm run dev      # development server
npm test         # automated tests
npm run build    # type check and production build
```

Set `VITE_CURRENCY` (for example in `frontend/.env.local`) to an ISO currency
code to change how prices are displayed. The default is `USD`.

## Sample accounts

The sign-in popup has a button for each role: customer, brand, dealership,
rental agency and admin. Passwords are neither checked nor stored. Changes are
kept in the browser's local storage; clear the site data to start again.

## Documentation

- [docs/APP.md](docs/APP.md): requirements, architecture and decisions
- [docs/PROGRESS.md](docs/PROGRESS.md): current state and next steps
- [Agent_PlayBook_2.0.md](Agent_PlayBook_2.0.md): how work is done here
