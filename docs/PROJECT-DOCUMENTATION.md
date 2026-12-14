# BBS Rebar — Project Handbook

A complete, self-hosted website and back-office for a rebar detailing and
estimation studio: a public marketing and portfolio site, a drawing/document
library that clients can read inside the page, an enquiry pipeline, a live bar
schedule estimator, a visual editor, and a visitor analytics desk.

This document is written for the person receiving the project: what it does,
how it is built, where everything lives, and how to run, brand, sell and hand it
on.

---

## 1. What this is

One Next.js application (server-rendered React) with a single SQLite database
file. There is no external CMS, no third-party account system, no paid backend
service required to run it. Everything the owner edits — words, sections,
colours, the logo, drawings, sample sets, contact details, mail credentials —
is stored locally and edited from `/admin`.

Built for:

- **Rebar detailers and estimators** who issue shop drawings, bar bending
  schedules and take-offs.
- **Fabricators and contractors** who need a credible web presence plus a
  place to keep sample sets and issue enquiries.

What a buyer gets:

1. A finished public website with 17 routes, an editorial dark/cream design,
   3D and scroll motion, a bar-schedule estimator and a document reading room.
2. A full admin desk with 12 working sections — no "coming soon" screens.
3. A single-file database that can be copied, backed up and moved anywhere.
4. Two ways to send enquiry mail (Resend API or SMTP), configured in the panel.
5. First-party visitor analytics with location, journeys and CSV export.

---

## 2. At a glance

| Item | Value |
| --- | --- |
| Framework | Next.js 16.2.10 (App Router), React 19.2.4 |
| Language | TypeScript, strict |
| Styling | Tailwind CSS 4 + hand-written CSS layers; Radix primitives; lucide icons |
| Motion | GSAP ScrollTrigger, Lenis smooth scroll, framer-motion, Three.js |
| Fonts | Anton (display) and IBM Plex Sans (text), self-hosted via @fontsource |
| Database | SQLite through Node's built-in `node:sqlite` — one file: `data/quotes.db` |
| Node version | 24 (`.nvmrc`); 22.13+ minimum, because of `node:sqlite` |
| Mail | `nodemailer` (SMTP) or the Resend HTTPS API |
| Auth | First-party sessions, hashed passwords, rate-limited sign-in |
| Deploy | Any Node 22+ host; the repo is also wired for Vercel previews |

No Stripe, no payment flow, no multi-tenant accounts. One studio, one database.

---

## 3. The public site

Seventeen routes. The main navigation is Home · Who We Are · Services (with two
children) · Drawing Samples · Contact.

| Route | What it is |
| --- | --- |
| `/` | Home. Dark hero with the "Every bar validated. Every length checked." headline, a self-playing reinforcement drawing walk-through, an interactive shop-drawing figure (Assembled / Exploded / Marks), service bands, proof and the closing call to action. |
| `/about` | The studio: who the audience is (fabricators, structural engineers, concrete contractors), how the desk works, a map block and the facts table in imperial units. |
| `/services` | The two studios as an index. |
| `/services/rebar-shop-drawings` | Rebar detailing studio: hero, the category's document folders (each opens in place, each sheet opens the reading room), "The work", the drawing note, the closing band. |
| `/services/bar-bending-schedules` | Bar information and schedules: same structure plus the **Inside the estimate** band with the live estimator and the method notes. |
| `/samples` | The sample room. Off by default (see §5, Samples) — when switched on it lists every published set by category. |
| `/samples/[folder]` | One set in the sample room. |
| `/contact` | Project brief form (name, company, email, phone, scope, tonnage, message), contact details with every saved number and address, and a written-reply note. |
| `/brand` | The brand page: Mark 01, the Bent Bar Monogram, lockups, clear space and usage. Useful as a sales asset when the studio is sold with its identity. |
| `/standards` | Codes and standards the drawings follow. |
| `/coverage` | Service coverage. |
| `/drawings` | Drawing gallery. |
| `/plant` | Plant/equipment content. |
| `/process` | How a job runs. |
| `/projects` | Project index. |
| `/projects/[slug]` | One project. |
| `/download` and `/downloads/[file]` | Download pages for the packaged source and the project archive. |

Plus generated `robots.txt`, `sitemap.xml` and the favicon/app icon.

Notable behaviour:

- **Units are imperial throughout** — feet and inches, lb/ft, lb and tons, with
  ASTM A615 bar data. Every figure in copy, drawing labels, spec tables, the
  estimator and the sample schedule follows the same convention.
- **Documents stay in the page.** A folder row expands to its sheets; a sheet
  opens the reading room over the same page: view-only, cursor zoom, watermark,
  pan and pager. Files are never linked as raw addresses.
- **Reduced motion is respected**; the custom cursor is skipped inside frames
  (so the visual editor's preview behaves normally).
- **Lock states.** If the site is set to maintenance or frozen, every public
  page renders the closed screen instead of content, and metadata flips to
  `noindex, nofollow`. The closed screen is fully editable (§4, Control).

---

## 4. The admin desk (`/admin`)

Twelve sections, numbered 00–11 (⌘K / Ctrl+K jumps anywhere). The desk is
behind its own sign-in; the first account created is the desk owner.

| Code | Section | What it does |
| --- | --- | --- |
| 00 | **Control** | Availability of the whole system: site mode (live / maintenance / frozen), desk mode (open / locked / frozen) and the closed-screen editor — line above the title, title, message, small print, button label and link, contact toggle, picture, and an auto-lift time. Also accounts, active sessions and the audit log. Restricted to the owner account. |
| 01 | **Overview** | The desk at a glance: new enquiries, content drafts, files on file, last publish, latest enquiries, and a "needs attention" list. |
| 02 | **Visual editor** | Live preview of the site in a frame; edit copy in place; reorder, hide and show sections; create new sections (text block, image + text, image slider) from the Build drawer. |
| 03 | **Content list** | Every copy line on the site, searchable, editable as plain text, with revisions. |
| 04 | **Files** | The document library: folders and sub-folders, multi-file upload (PDF, PNG, JPG, WebP, SVG, DWG, DXF, XLSX, CSV, ZIP, up to 25 MB), covers, titles, descriptions, publish switches, categories, search, per-folder live status ("On site" with the page name, "No page", "Hidden"), and a "View page" shortcut. |
| 05 | **Samples** | Sample categories: create, rename, reorder, hide; file sets into categories. Order drives the running order on the site. |
| 06 | **Brand** | Logo files and the brand record used across the site and metadata. |
| 07 | **Colour** | The whole palette as tokens (background, surface, ink, accent, lines…), with presets, a generated preview and a saved theme applied site-wide. |
| 08 | **Enquiries** | The pipeline: status (new / quoted / won / lost…), priority, notes, search, bulk status changes, CSV export. The badge shows the open count. |
| 09 | **Settings** | Business identity (name, tagline, legal name, registration), contact points — primary phone, WhatsApp, email, enquiry notifications, studio address, second desk — **plus any number of extra phone numbers and email addresses, each with a label**, and social profiles. Saved values go live immediately. Also password change, database backup and JSON content export. |
| 10 | **Mail** | Sending method (Resend API key or SMTP: Google `smtp.gmail.com` with an app password), from-name, reply-to, and a test send. Credentials are stored in the database, not in files. |
| 11 | **Visitors** | First-party analytics: visits, unique visitors, pages, referrers, device and location, session journeys, date ranges and CSV export. Data is pruned after 180 days. |

Working details worth knowing:

- **Auth**: session cookie, hashed session tokens, attempt throttling, and
  sign-out. Frozen desk mode revokes non-owner sessions immediately.
- **Saving**: server actions with flash messages; path-based status routes for
  settings and colour (no query strings). Every write is logged in the audit
  table.
- **Backups**: "Download .db backup" produces a consistent copy of the whole
  database (enquiries, copy, settings, accounts, mail credentials), and the
  JSON export gives the editable content without passwords.
- **Uploads** live in `public/uploads` and are served with size-stamped URLs
  (`?v=<bytes>`) so a replaced file never serves a stale cache.

---

## 5. Features in depth

### Document library and sample categories

Folders hold documents. A document has a title, description, kind, sheet
number, cover and publish flag. A public page shows a folder only when the
folder, its files and its category are all published, and when the category is
one that page reads. Two service pages currently read categories:

- Rebar shop drawings → *Rebar detailing*
- Bar information & schedules → *Estimation detailing* and *Bar bending
  schedules*

A category no page reads stays in the desk; the file library says so on the
folder card and in the upload confirmation, so a set can never be published
into nowhere by accident.

### Live bar schedule estimator

Lives at `/services/bar-bending-schedules#estimator`. Imperial ASTM A615 data
(#3, #4, #5, #6, #8, #10). Controls: size, length, count, 20d hook allowance.
Outputs cut length, unit weight, total weight and tons, plus a bar schedule
where marks can be added and removed. Worked example baked into the copy: #5,
16 ft, 10 pcs, hooks on → 17.04 ft / 1.043 lb/ft / 177.7 lb / 0.089 tons.
Laps, waste and bend deductions are excluded and the page says so.

### Enquiries

The public form posts to a server action; a JSON integration route
(`/api/quotes`, guarded by `QUOTE_ADMIN_TOKEN`) accepts the same payload from
other systems. Each enquiry gets a reference, can be assigned a status and
priority, carries staff notes, and triggers a notification mail. The desk can
export everything to CSV.

### BBS Assist

A small on-site assistant that answers questions from a curated knowledge base
(services, standards, process, contact) — deliberately local and deterministic,
rate-limited to 20 requests a minute. It is not an LLM integration and costs
nothing to run.

### Visitor analytics

Pages, referrers, entry/exit, session journeys, device class and location from
edge headers (optional lookup through `VISIT_GEO_URL`). IPs are stored only as a
salted hash. Ranges, per-session views and CSV export sit under section 11.

### Visual editor and custom sections

Copy lives in the database as keyed lines with revisions; the code holds the
defaults. The editor edits both with a live preview. Section layout (order,
visibility) is stored per page. Three custom section types can be created from
the desk: text block, image + text, image slider — with eyebrow, heading, body,
button, image or slides, and side.

### Brand and colour

The identity is "Mark 01 — the Bent Bar Monogram": one continuous bar path with
real bend radii, drawn as a detail rather than a decorative glyph. Logo files
(colour, reversed, mark, lockups, OG image) live in `public/brand` and can be
replaced from the Brand screen. The palette is design tokens (cream, deep
near-black, copper accent) managed from the Colour screen, with presets and a
generated preview.

---

## 6. Data model

One SQLite file, `data/quotes.db`, 19 tables, created automatically on first
request.

| Group | Tables |
| --- | --- |
| Enquiries | `quote_requests` (the enquiry), `enquiry_notes` |
| Accounts | `users`, `sessions`, `login_attempts`, `audit_log` |
| Content | `content`, `content_revisions`, `section_layout`, `custom_sections` |
| Library | `folders`, `media`, `sample_categories` |
| Site identity | `settings` (key/value), `brand_assets`, `site_control` |
| Analytics | `visits`, `visit_pages`, `visit_geo` |

Notes: `content` stores published copy by key; revisions keep the edit history.
`settings` holds business, contact, extra phone/email lists (JSON), social links
and mail credentials. `site_control` holds the availability modes and the
closed-screen copy.

---

## 7. Running it

Requirements: Node 24 (or 22.13+), npm.

```bash
npm ci
npm run dev        # http://localhost:3000
npm run build      # production build
npm start          # serve the build
```

- The database is created at `data/quotes.db` on first request. Set
  `QUOTE_DB_PATH` to move it.
- Flush the write-ahead log before copying the file:
  `python3 -c "import sqlite3;sqlite3.connect('data/quotes.db').execute('PRAGMA wal_checkpoint(TRUNCATE)')"`.
- `scripts/seed-admin.ts` creates or resets the first sign-in account from
  `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` (run it with
  `node --experimental-strip-types scripts/seed-admin.ts`). `npm run seed` runs
  the sample copy/enquiries seeder (`scripts/seed-quotes.ts`), and
  `scripts/seed-sample-library.ts` seeds the drawing library.
- `RUN.txt` at the repo root is the short human version of these steps and is
  shipped with the packaged archive.

### Environment variables

| Variable | Used for |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Absolute URLs in metadata, sitemap and OG tags |
| `QUOTE_DB_PATH` | Alternative database location |
| `QUOTE_ADMIN_TOKEN` | Bearer token for the JSON enquiry endpoint |
| `RESEND_API_KEY` | Resend mail (alternative to SMTP) |
| `ENQUIRY_FROM` | Default from-name/address when mail settings are empty |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | First-account seeding |
| `VISIT_SALT` | Salt for the hashed IP in analytics |
| `VISIT_GEO_URL` | Optional geo-lookup endpoint for visitor location |

Mail (Resend key or SMTP host/user/pass) is normally set in the panel at
`/admin/mail`, so no mail secret needs to live in `.env`.

---

## 8. Deploying

Any host that runs Node 22+ with a writable disk for `data/` and
`public/uploads`.

- **Vercel or similar**: the repo ships Next config for preview deploys; the
  build runs on the provider and the deploy tool in the workspace can create a
  preview URL. Note that a serverless host needs persistent storage for
  `data/quotes.db` and `public/uploads`, so use a volume/VM plan if the desk
  must keep its data.
- **A small VPS** is the simplest fit: `npm ci && npm run build && npm start`
  behind Nginx or Caddy, with `data/` backed up nightly.
- **Static export**: `npm run export` produces an `out/` build of the public
  pages only — the admin desk and the database-backed features need the Node
  server.

Maintenance: back up the database from Settings (or copy the file with the WAL
flushed). Upgrades are `git pull`, `npm ci`, `npm run build`, restart. The
database is upgraded in place; the schema grows columns automatically.

---

## 9. Handover checklist for the buyer

1. Sign in at `/admin/login`. Create the owner account if the database is
   fresh (`ADMIN_*` env vars, or the first-run screen).
2. **Settings**: company name, tagline, legal name, registration, phone,
   WhatsApp, email, enquiry notifications, address, extra numbers and
   addresses, social profiles.
3. **Brand**: replace the logo files with the final artwork if the identity is
   being adapted.
4. **Colour**: confirm the palette against brand guidelines.
5. **Files / Samples**: create the categories you want clients to read, upload
   the real sets, publish them, and file each folder into the category whose
   service page should list it.
6. **Mail**: add a Resend key or the SMTP user and app password, then send a
   test mail. Change the seeded password.
7. **Content**: use the visual editor and Content list to replace any demo copy
   and the closing call to action.
8. **Control**: leave the site live, and write the maintenance copy so the
   closed screen sounds like your studio if it is ever used.
9. Copy `data/quotes.db` and `public/uploads` into the new host, or start
   clean and delete them before first run for a blank handover.
10. Keep the source private if the shipped database contains mail credentials
    (Settings backup includes them).

---

## 10. Honest limitations

- No online payments, invoicing or client logins: enquiries are an email-style
  pipeline, not a portal.
- BBS Assist is a curated answer engine, not a general AI model.
- The sample room is switched off by default; the two service pages are the
  public library surface.
- Analytics is first-party and cookie-light; it is not a replacement for
  Google Analytics, and it keeps 180 days.
- SQLite is ideal for one studio; if several editors hammer the desk at once
  for heavy use, move to Postgres and swap `src/lib/db.ts`.
- The estate is a single Next.js app: one deploy, one database, one admin.

---

## 11. File map (for the next developer)

```
src/app/                 routes (17 public, admin, 14 API endpoints)
  services/[slug]/       service pages incl. the estimator band
  admin/(panel)/         the 12 admin sections
src/components/site/     public components (header, footer, drawings, estimator…)
src/components/admin/    desk components (editor, tables, uploads)
src/lib/                 domain logic: db, settings, media, enquiries, mail,
                         control, visits, sample-docs, copy, theme, auth
src/app/globals.css      design system: tokens, type scale, motion, components
public/brand/            logo files and the OG image
public/uploads/          library files (served size-stamped)
scripts/                 seeders (admin, copy, sample library)
data/quotes.db           the database (single source of state)
reports/                 printable calculation sheets
.mlai/                   team notes: architecture, conventions, decisions, deploy
```

Practical notes: the site's smooth scroll is Lenis, and any scrollable overlay
needs `data-lenis-prevent`. Media URLs go through `versioned()`/`previewFor()`
in `src/lib/media.ts`. Admin URLs use path segments, never query strings. The
`.mlai/` folder records the decisions behind all of this.

---

## 12. What makes it sellable

- The work is the product: the site is built around drawings, schedules and
  documents, not stock copy and generic cards.
- Everything a studio changes daily — words, sections, colours, logo, files,
  contact points, availability — is in the panel, not in code.
- It runs with no subscription: one Node process and one database file.
- The estimator is a genuine differentiator for a rebar business, and it is the
  same calculator the detailing team works to.
- The buyer receives the brand as a system (Mark 01, palette, type, motion),
  ready to carry onto drawings, site boards and hoardings.

---

*Built for BBS Rebar · estimation and detailing. Document version 1.0.*
