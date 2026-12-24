# One Cloudflare Worker renders everything, within the free plan

Hosting must cost nothing, so the storefront, admin and API are one Cloudflare Worker with D1 for data and R2 for uploaded images. The free plan allows about 10 ms of CPU per request and 5 million D1 rows read per day. Vercel Hobby and GitHub Pages forbid shops, and Supabase pauses idle projects.

## Consequences

- Pages are rendered on the server with Preact, with small browser bundles only for the cart and the admin.
- The whole catalogue summary (about 500 products) is held in Worker memory and reloaded when its version number changes. A page view then reads one row instead of thousands. Filtering and search run on that copy. Every write to Products, Categories, Brands or site content must bump the version. Orders and text pages are read from D1 each time.
- A new Worker needs 20 to 40 ms for its first page, measured on Cloudflare. So Workers Cache keeps finished pages, and every write that changes a page drops them. Its key leaves out the host name, so one deployment must not serve two public addresses.
- With Workers Cache on, static files count toward the free 100,000 requests a day too.
- Images pulled from the old site ship as static assets, because they need no storage or CPU time. Only images uploaded later go to R2.
- R2 bills above 10 GB, so uploads stop at a cap set well below that.
