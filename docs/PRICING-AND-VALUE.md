# What this project is worth — and why

A valuation note for the BBS Rebar website and admin desk: what a buyer is actually
receiving, what it costs to build from scratch, the three ways it is normally sold,
and the honest reasons it is priced above a bought-in template.

Every figure below is either counted from this repository or labelled as an
**estimate**. Nothing here is market research.

**Currency.** Prices are quoted in Indian rupees (INR) first, because the studio is
in India and a sale to a single business usually settles in INR. US dollar figures
in brackets use **₹85 = $1** — an assumption, not a live rate. Convert at the day's
rate before quoting anyone.

---

## 1. How much code is being sold

Counted from this repository:

| What | Count |
|---|---|
| TypeScript / TSX source files | **203** |
| Lines of TypeScript in `src/` | **35,399** |
| Hand-written CSS (`globals.css` + `admin.css`) | **3,568** lines |
| Page routes (`page.tsx` and `page.ts`) | **42** — 17 public, the rest admin and status pages |
| Admin desk sections (nav codes 00–11) | **12** |
| SQLite tables created at first run | **19** |
| API route files | **14** |
| Runtime npm dependencies | **17** |

That is a product, not a page. A five-page brochure site is 1,500–3,000 lines and
one weekend of work; this is roughly ten times that in the public site alone, and
the admin desk underneath it is larger than the public site.

---

## 2. What it would cost to build again

The build below is scoped at **520 hours** of senior full-stack work. It is an
estimate of what an agency or a senior freelancer would bill to reproduce this
scope, not a record of the hours actually spent.

| # | Module | Hours | Why it exists — and why it cannot be bought off the shelf |
|---|---|---|---|
| 1 | Design system, brand mark, colour and type tokens | 64 | The mark, the copper-on-carton palette, the five-step type scale and the spacing scale are used by every screen. A theme bought online does not carry a rebar detailing studio's voice. |
| 2 | Public site: 17 routes, scroll motion, 3D build sequence, drawing walk-through, reading room | 120 | This is the differentiator. The home page assembles a member bar by bar; the drawing viewer lets a buyer inspect a sheet without downloading it. No template ships this. |
| 3 | Live bar-bending estimator and bar schedule | 32 | ASTM A615 bar data, hook allowance, lb/ft to tons conversion, add/remove marks, totals. This is domain maths with a specific customer's workflow, written from scratch. |
| 4 | Document library: folders, categories, uploads, covers, publish rules, in-page viewer | 56 | Files have to live next to the page that offers them, be filed by category, be re-orderable, and be withheld without deleting. Every one of those rules is custom. |
| 5 | Admin shell: sign-in, sessions, audit trail, ⌘K jump palette | 40 | A real back office has roles, expiring sessions, and a record of who changed what. A CMS plugin gives you none of the audit trail. |
| 6 | Visual editor, content list, revisions, custom sections | 64 | Editing the live page in place, with a revision history and the ability to add a text block, image-and-text band or image slider without a developer. |
| 7 | Enquiry pipeline, notes, CSV export, mail delivery | 40 | Enquiries arrive from the site, are worked in the desk, and are mailed out through either a mailbox (SMTP) or an API sender. Two delivery paths, one switch. |
| 8 | Visitor analytics: visits, pages, location, journey, export, pruning | 32 | First-party analytics with no third-party script, no cookie banner, and a 180-day retention rule. Location comes from edge headers; addresses are salted-hashed, never stored raw. |
| 9 | Settings, brand, colour, mail, control screens, backup and export | 40 | Everything the owner needs to change without a developer: brand assets, palette, mail credentials, maintenance locks, database backup, full CSV export. |
| 10 | QA, accessibility, browser passes at phone and desktop, docs, packaging | 32 | Two-width browser checks on every route, contrast and overflow fixes, keyboard focus, reduced-motion fallbacks, and the handover package. |
| | **Total** | **520** | |

Hourly bands used (senior freelance, India):

- floor **₹1,000/hr** → ₹5,20,000
- mid **₹1,500/hr** → **₹7,80,000**
- agency **₹2,500/hr** → ₹13,00,000

The tiers in the next section are built off the **₹7,80,000 mid** figure.

---

## 3. The three ways to sell it

### Tier 1 — Code and a single-business licence, buyer installs

**₹4,00,000 – ₹5,00,000** (~$4,700 – $5,900) — about half the build cost
(51–64% of the ₹7,80,000 mid figure).

You receive the full source, a working database, the run instructions, and the
right for **one business** to run it on **one domain**. You install it, or your
hosting provider does; setup support is limited to questions, not work.

Priced below build cost on purpose: the buyer carries the install, the content
replacement and the risk of the first deploy.

### Tier 2 — Installed, rebranded, trained, 30 days of support *(recommended ask)*

**₹7,50,000 – ₹9,50,000** (~$8,800 – $11,200). Ask **₹8,50,000**.

Everything in Tier 1, plus:

- installed on the buyer's server or hosting account, with the domain pointed
- logo, name, colours, contact details and copy swapped for the buyer's business
- the buyer's own sample drawings loaded and filed into the library
- a walkthrough session recorded for the buyer's team
- 30 days of bug fixes after handover

This is the normal sale. It removes the two things that stop a non-technical buyer:
the deploy, and the content swap.

### Tier 3 — Turnkey launch

**₹12,00,000 – ₹18,00,000** (~$14,000 – $21,000).

Everything in Tier 2, plus service-page copywriting for the buyer's own services,
a full sample drawing set prepared and filed, deployment to their infrastructure,
search metadata and structured data set for their market, and 90 days of support.

### Not a price: selling it as a marketplace template

The same code could be listed at **₹5,000 – ₹15,000** as a one-off theme. That is
rejected here. It prices a custom estimator, an audit trail and a document reading
room at the value of a carousel component, and it destroys the buyer's exclusivity.

---

## 4. Why it costs more than a template

The parts a buyer cannot get anywhere else, each verified in this repository:

1. **A working estimator, not a contact form.** The bar schedule does real ASTM A615
   arithmetic. Verified worked example: **#5 bar, 16 ft cut length, 10 pieces, hooks
   on** → 17.04 ft per bar, 1.043 lb/ft, **177.7 lb**, **0.089 tons**. The buyer's
   own staff can check that on paper.
2. **Sheets read in the page.** Visitors open drawings in the site's own reading
   room — zoom, watermark, no download — instead of hitting a PDF that scrolls out
   of the browser. For a detailing business, the drawing *is* the sales pitch.
3. **The admin is built from the site's own tokens.** The desk uses the same colour,
   type and spacing scale as the site, so the buyer's staff are not learning two
   interfaces. A CMS plugin always looks like the plugin.
4. **Publishing rules, not just uploads.** Every file is filed into a category and
   appears on the service page that offers it; a sheet can be withheld from the site
   without being deleted from the library.
5. **First-party analytics.** Visits, pages, location and journey stored in the
   buyer's own database. No third-party script, no cookie banner, no data leaving
   the server, raw addresses never stored.
6. **Two mail delivery paths with one switch.** A normal mailbox (SMTP) or an API
   sender; the owner changes it in the desk, not in code.
7. **Lock screens and maintenance mode.** The owner can close the site or the desk,
   with their own wording, while keeping one page open — useful during a launch or a
   content migration.
8. **Revision history and an audit trail.** The owner can see what changed and undo
   copy changes; the desk records who did what.
9. **No subscription.** Nothing here bills monthly per seat. The buyer owns the code
   and the database.

---

## 5. What honestly lowers the value

State these to a buyer before they ask:

- **The sample content is demo content.** Drawings, project names and copy were
  written to demonstrate the system. A buyer must replace them — that is most of
  Tier 2's work.
- **SQLite, one database file.** Excellent for one studio: no database server, the
  whole state is one file you can copy. It is not built for many tenants or heavy
  concurrent writing.
- **No payments and no client portal.** Enquiries come in; nobody pays through the
  site and clients do not sign in to see their own project.
- **The database carries saved mail credentials.** Whoever receives the database
  inherits the mail settings. The seller must clear them, and the buyer must set
  their own before going live.
- **Windows of the build are opinionated.** The scroll motion and the 3D sequence
  are designed for this brand; a buyer with a very different visual identity is
  paying partly for work they will change.

---

## 6. Running costs the buyer carries

Estimates, to be confirmed with the actual provider:

| Item | Cost |
|---|---|
| Small VPS (Node 24, 1–2 GB) | ₹600 – ₹1,500 / month |
| Domain | ₹900 – ₹1,200 / year |
| Mail | free tier on most API senders; a mailbox is separate |
| Backups | included — the database is one file; copy it on a schedule |
| Maintenance | ₹30,000 – ₹60,000 / year for dependency updates, small changes and monitoring |

---

## 7. Terms that protect both sides

- **Payment:** 50% on agreement, 30% on a staging link the buyer can click, 20% on
  handover.
- **What transfers:** source code and database on full payment.
- **Licence:** Tier 1 is one business, one domain. Tier 2 and 3 are the same licence
  with the install and content work included. Resale or a second deployment is a
  separate licence.
- **Credentials:** the seller clears saved mail credentials and login passwords
  before transferring the database; the buyer sets their own before going live.
- **Support window:** 30 days (Tier 2) or 90 days (Tier 3) from handover, bugs only.
  New features are quoted separately.

---

## 8. Assumptions behind these numbers

1. Hourly bands are Indian senior freelance / small-agency rates as of writing, not
   surveyed this month.
2. **₹85 = $1.** Convert at the day's rate.
3. The buyer is **one** detailing or estimation business in the US/Canada market,
   selling to it directly — not a reseller, not a multi-tenant SaaS.
4. The 520 hours are a reproduction estimate for this scope, not a timesheet.
5. No revenue, traffic or brand value is included. A buyer who expects the site to
   bring work should be priced on that separately, as a share of the work it wins,
   not folded into the code price.

---

*Companion document: `docs/PROJECT-DOCUMENTATION.md` — routes, modules, data model
and operating instructions.*
