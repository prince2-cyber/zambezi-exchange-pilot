# Zambezi Exchange — founding pilot

The business network behind tourism: a B2B web app for Victoria Falls operators.
Verified business profiles, an opportunity exchange and capacity listings.

No build step and no dependencies. Node `http` server, a JSON file store and a
single-page vanilla JS client.

## Run

```bash
PORT=4321 node server.js
```

Open `http://127.0.0.1:4321`.

The first start creates `data/db.json` from `lib/seed.js`. Delete that file to
start again from the seed data.

## Test accounts

Password for each: `pilot2026`

| Email | Business | State |
| --- | --- | --- |
| `tendai@kazuma.example` | Kazuma River Lodge | Verified |
| `rudo@drift.example` | Drift Edge Adventures | Verified |
| `peter@skyline.example` | Skyline Air | Verified |
| `ann@heritage.example` | Heritage Rail Journeys | Verified |
| `farai@kiya.example` | Kiya Sourcing Co. | Verified |
| `grace@nkosi.example` | Nkosi Guest House | Pending |
| `admin@zambeziexchange.co` | Zambezi Exchange | Pilot admin |

Seed invite code: `ZE-KASA-9M3T`.

## Rules the app enforces

- A business that joins with an invite starts as pending. It can edit its
  profile but cannot post, answer or request capacity.
- Contact details (email and phone) are visible only to verified businesses
  and the pilot admin. A pending business sees names, categories, towns,
  about text and services, and is told why contacts are hidden.
- A request is not a booking. Only the supplier confirms a request.
- Each business sees its own confidential records only.

## Files

- `server.js` — HTTP routes, sessions, verification gate, invite flow.
- `lib/store.js` — JSON file store.
- `lib/seed.js` — pilot seed data.
- `public/` — single-page app, styles and logo.
- `ZAMBEZI-EXCHANGE-STRATEGY.md` — the strategy document behind the pilot.
