# City Com

The City Com shop: an English (default) and Arabic storefront, a Cart that is sent as a WhatsApp message, and an admin for all content. It runs as one Cloudflare Worker on the free plan.

- Words we use: [GLOSSARY.md](GLOSSARY.md)
- Why it is built this way: [docs/adr](docs/adr)
- Going live (Arabic): [docs/launch.md](docs/launch.md)

## Run it locally

Needs Node 22.18 or later.

```sh
npm install
cp .dev.vars.example .dev.vars
npm run db:local     # creates the local database and fills it from seed/catalogue.sql
npm run dev          # http://localhost:8787, admin at /admin
```

The local sign-in uses `DEV_LOGIN_EMAIL` from `.dev.vars` instead of Google. It only works on localhost.

## Check it

```sh
npm run typecheck
npm test
```

## Trial copy

`npm run deploy:trial` updates the test site described in `wrangler.trial.jsonc`. It needs `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. `npm run db:trial` resets its Products.

## Where things are

| Path | What |
| --- | --- |
| `src/index.tsx` | The Worker: security headers, redirects, routes |
| `src/catalogue.ts` | The in-memory catalogue. Every catalogue write goes through `writeCatalogue` |
| `src/storefront/` | Pages Visitors see, rendered on the server |
| `src/admin/`, `src/client/admin/` | Admin sign-in and API, and the admin app |
| `src/orders.ts` | Recording and moving Orders, and what that does to stock |
| `src/shared/` | Code used on both sides, including the Order Message |
| `scripts/import-content.ts` | Turns the content pulled from the old site into `seed/` and `public/media/` |

`npm run import -- <folder>` regenerates the seed from a fresh pull. Loading the seed **replaces all Products, Categories and Brands**, so never load it into the live database after the shop starts editing there.
